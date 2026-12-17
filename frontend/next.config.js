const fs = require('fs')
const path = require('path')

// O webpack do Next 14.1 não parseia `#private in obj` (ES2022) usado pelo
// undici, que só é importado pelas variantes "node" dos pacotes @firebase/*.
// Como o Firebase só executa no browser, aliasamos cada @firebase/* para sua
// entrada browser/default — eliminando o undici do grafo de módulos.
function pickBrowserEntry(pkg) {
  const exp = pkg.exports && pkg.exports['.']
  if (!exp) return null
  if (typeof exp === 'string') return exp
  if (typeof exp !== 'object') return null

  const browser = exp.browser
  const candidates = [
    typeof browser === 'string' ? browser : browser && (browser.import || browser.default || browser.require),
    typeof exp.esm5 === 'string' ? exp.esm5 : null,
    typeof exp.default === 'string' ? exp.default : exp.default && (exp.default.import || exp.default.default),
    typeof exp.module === 'string' ? exp.module : null,
    typeof exp.import === 'string' ? exp.import : null,
  ]
  return candidates.find((c) => typeof c === 'string') || null
}

function firebaseBrowserAliases() {
  const aliases = {}
  // Varre node_modules/@firebase e cópias aninhadas (ex.: firebase/node_modules/@firebase)
  const scopes = [
    path.join(__dirname, 'node_modules', '@firebase'),
    path.join(__dirname, 'node_modules', 'firebase', 'node_modules', '@firebase'),
  ]

  for (const dir of scopes) {
    if (!fs.existsSync(dir)) continue
    for (const name of fs.readdirSync(dir)) {
      if (aliases[`@firebase/${name}$`]) continue // primeira ocorrência vence
      const pkgJsonPath = path.join(dir, name, 'package.json')
      if (!fs.existsSync(pkgJsonPath)) continue

      let pkg
      try {
        pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'))
      } catch {
        continue
      }

      const entry = pickBrowserEntry(pkg)
      if (entry) {
        aliases[`@firebase/${name}$`] = path.join(dir, name, entry)
      }
    }
  }
  return aliases
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Firebase resolve variantes "esm-node" (undici) no bundle de servidor;
  // transpilar faz o SWC parsear private fields (#) corretamente.
  transpilePackages: ['firebase', 'undici', '@firebase/functions', '@firebase/auth', '@firebase/firestore', '@firebase/storage', '@firebase/messaging', '@firebase/app-check', '@firebase/analytics'],
  // Export estático para Firebase Hosting (sem servidor Node)
  output: 'export',
  experimental: {
    // Necessário para o shim de `self` em instrumentation.ts durante o prerender
    instrumentationHook: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.api-sports.io',
      },
      {
        protocol: 'https',
        hostname: 'media-1.api-sports.io',
      },
      {
        protocol: 'https',
        hostname: 'media-2.api-sports.io',
      },
      {
        protocol: 'https',
        hostname: 'media-3.api-sports.io',
      },
      {
        protocol: 'https',
        hostname: 'media-4.api-sports.io',
      },
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
    ],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      ...firebaseBrowserAliases(),
    }
    return config
  },
}

module.exports = nextConfig
