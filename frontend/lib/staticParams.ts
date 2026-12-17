// Gera uma amostra de ids para generateStaticParams no export estático
// (Firebase Hosting). As páginas são client components que buscam os
// dados reais na API — estes shells apenas pré-renderizam o HTML.
// Ids fora da amostra são cobertos pelos rewrites do firebase.json,
// que servem o shell da rota para qualquer /rota/<id>.

export function staticIds(ate: number, chave: 'id' | 'ligaId' = 'id') {
  return Array.from({ length: ate }, (_, i) => ({ [chave]: String(i + 1) }))
}
