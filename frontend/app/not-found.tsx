import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-midnight-950 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 font-extrabold text-2xl mb-4">
        404
      </div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">Página Não Encontrada</h1>
      <p className="mb-6 text-sm text-gray-600 dark:text-slate-400 max-w-sm">
        A página ou partida que você procura não existe ou foi movida.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 shadow-sm"
      >
        Voltar para os Jogos de Hoje
      </Link>
    </div>
  )
}
