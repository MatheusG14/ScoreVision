// ============================================
// CLI: npm run importar:ligas | importar:escudos
// Flags: --liga=slug (repetível), --tudo,
//        --so-novos, --forcar, --sem-wikimedia
// ============================================

import 'dotenv/config'
import { importarLigasEEscudos } from '../src/services/escudos/importador'

async function main() {
  const args = process.argv.slice(2)
  const ligas = args.filter((a) => a.startsWith('--liga=')).map((a) => a.split('=')[1])
  const tudo = args.includes('--tudo')
  const soNovos = args.includes('--so-novos')
  const forcar = args.includes('--forcar')
  const semWikimedia = args.includes('--sem-wikimedia')

  if (!tudo && !ligas.length) {
    console.log(`Uso:
  npm run importar:ligas -- --tudo            # todas as ligas ativas do config
  npm run importar:escudos -- --liga=brasileirao-a [--liga=libertadores]
  Flags: --so-novos (pula existentes), --forcar (reimporta), --sem-wikimedia`)
    process.exit(0)
  }

  await importarLigasEEscudos({ ligas, soNovos, forcar, pularWikimedia: semWikimedia })
}

main().catch((e) => {
  console.error('Falha na importação:', e)
  process.exit(1)
})
