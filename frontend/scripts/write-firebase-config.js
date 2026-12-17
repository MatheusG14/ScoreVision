// Gera public/firebase-config.json a partir das NEXT_PUBLIC_FIREBASE_*
// para a service worker (que não tem acesso a envs em runtime).
// Roda automaticamente via "prebuild" antes de `next build`.
// Carrega .env.local > .env.production > .env (mesma precedência do Next).
const fs = require('fs')
const path = require('path')

const frontendDir = path.join(__dirname, '..')

function parseEnvFile(file) {
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m || line.trim().startsWith('#')) continue
    out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

// process.env tem prioridade máxima; depois .env.local, .env.production, .env
const fileEnv = {
  ...parseEnvFile(path.join(frontendDir, '.env')),
  ...parseEnvFile(path.join(frontendDir, '.env.production')),
  ...parseEnvFile(path.join(frontendDir, '.env.local')),
}
const get = (k) => process.env[k] || fileEnv[k] || ''

const config = {
  apiKey: get('NEXT_PUBLIC_FIREBASE_API_KEY'),
  authDomain: get('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'),
  projectId: get('NEXT_PUBLIC_FIREBASE_PROJECT_ID'),
  storageBucket: get('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: get('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
  appId: get('NEXT_PUBLIC_FIREBASE_APP_ID'),
}

const out = path.join(frontendDir, 'public', 'firebase-config.json')
fs.writeFileSync(out, JSON.stringify(config, null, 2) + '\n')
console.log('firebase-config.json gerado:', out, '| projectId:', config.projectId || '(vazio)')
