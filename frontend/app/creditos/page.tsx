import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Créditos e direitos — ScoreVision',
  description: 'Fontes de dados, licenças e créditos dos escudos e logos utilizados no ScoreVision.',
}

const FONTES = [
  {
    nome: 'API-Football (API-Sports)',
    tipo: 'Dados de jogos, times e logos',
    licenca: 'Termos de uso da API-Football — plano gratuito para uso não comercial com atribuição',
    url: 'https://www.api-football.com',
  },
  {
    nome: 'Wikimedia Commons / Wikidata',
    tipo: 'Escudos em SVG',
    licenca: 'Apenas arquivos com licença livre verificada (domínio público, CC0, CC-BY, CC-BY-SA). Autor e licença registrados por escudo no manifesto de importação.',
    url: 'https://commons.wikimedia.org',
  },
  {
    nome: 'Arquivos locais do projeto',
    tipo: 'Escudos fornecidos em /assets/escudos/',
    licenca: 'Fornecidos pelo projeto — verificar licença de cada arquivo antes de distribuir',
    url: null,
  },
  {
    nome: 'Fallback gerado',
    tipo: 'Círculo com sigla e cores do clube',
    licenca: 'Gerado pelo ScoreVision — sem uso de imagem de terceiros',
    url: null,
  },
]

export default function PaginaCreditos() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold">Créditos e direitos</h1>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <strong>Aviso:</strong> Escudos e logos de clubes, ligas e seleções são marcas registradas de seus
        respectivos titulares. São exibidos apenas para fins de identificação e referência, conforme os
        termos de uso de cada fonte. O ScoreVision não detém direitos sobre essas marcas.
      </p>

      <section className="mt-6 space-y-4">
        <h2 className="text-lg font-semibold">Fontes de dados e imagens</h2>
        {FONTES.map((f) => (
          <div key={f.nome} className="rounded-xl border border-gray-200 p-4 dark:border-white/10">
            <p className="font-semibold">{f.nome}</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">{f.tipo}</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Licença: {f.licenca}</p>
            {f.url && (
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">
                Visitar fonte →
              </a>
            )}
          </div>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Como funciona a importação</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
          O catálogo de ligas é definido em <code>backend/config/ligas.config.json</code> (ligue/desligue
          com <code>ativa</code>). Escudos são importados por <code>npm run importar:escudos</code> com
          prioridade: arquivo local → SVG do Wikimedia (licença livre) → logo da API → fallback com sigla.
          Cada escudo registra fonte, licença, autor e hash no manifesto
          (<code>frontend/public/escudos/manifest.json</code>) e na tabela <code>escudos</code> do banco.
        </p>
      </section>
    </main>
  )
}
