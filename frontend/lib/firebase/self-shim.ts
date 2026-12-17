// Shim de `self` para SSR/prerender (Node não tem `self`).
// DEVE ser o primeiro import de qualquer módulo que importe 'firebase/*':
// as builds browser dos pacotes @firebase executam `fetch.bind(self)` no
// top-level e quebrariam com ReferenceError durante o prerender.
// `self` aponta para globalThis (que já tem fetch/crypto nativos no Node).
const g = globalThis as Record<string, unknown>
if (typeof g.self === 'undefined') {
  g.self = g
}
