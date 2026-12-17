// Shim de `self` para o prerender/export estático (SSR no Node).
// As builds browser dos pacotes @firebase/* executam `fetch.bind(self)`
// no top-level; no Node, `self` não existe. Apontamos para globalThis,
// que já possui fetch/crypto nativos.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const g = globalThis as Record<string, unknown>
    if (typeof g.self === 'undefined') {
      g.self = g
    }
  }
}
