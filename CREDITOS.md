# Créditos e Direitos — ScoreVision

> **Aviso:** Escudos e logos de clubes, ligas e seleções são **marcas registradas** de seus respectivos
> titulares. São exibidos apenas para fins de **identificação e referência**, conforme os termos de uso
> de cada fonte. O ScoreVision não detém direitos sobre essas marcas.

## Fontes de dados

| Fonte | Uso | Licença / termos |
|---|---|---|
| **API-Football (API-Sports)** | Jogos, estatísticas, classificação, logos de times e ligas | Plano gratuito para uso não comercial com atribuição — https://www.api-football.com |
| **Wikimedia Commons / Wikidata** | Escudos em SVG | Somente arquivos com licença livre verificada (domínio público, CC0, CC-BY, CC-BY-SA). Autor e licença gravados por escudo em `frontend/public/escudos/manifest.json` |
| **Arquivos locais** (`assets/escudos/`) | Escudos fornecidos pelo projeto | Verificar a licença de cada arquivo antes de redistribuir |
| **Fallback gerado** | Círculo com sigla e cores | Gerado pelo ScoreVision, sem imagem de terceiros |

## Pipeline de importação

```bash
cd backend
npm run importar:ligas                 # todas as ligas ativas do catálogo
npm run importar:escudos -- --liga=brasileirao-a   # uma liga
npm run importar:escudos -- --liga=a --liga=b --so-novos
npm run importar:escudos -- --tudo --forcar --sem-wikimedia
```

- **Catálogo**: `backend/config/ligas.config.json` — ligas ativas/inativas, tipo, prioridade, `apiId`.
- **Aliases**: `backend/config/aliases.json` — nomes alternativos para deduplicar clubes entre fontes.
- **Saída**: `frontend/public/escudos/{slug}.svg|png` + `manifest.json` (fonte, licença, autor, hash).
- **Banco**: tabela `escudos` (slug, formato, fonte, licença, url_original, hash) — criada automaticamente se o Postgres estiver disponível.
- **Relatório**: `backend/reports/importacao-*.json` com totais, formatos e times sem escudo.

### Regras de licenciamento implementadas

1. Wikimedia só é consultado para **SVG**; arquivos sem licença livre verificável são ignorados.
2. SVGs passam por sanitização (remoção de `<script>`, handlers `on*`, `javascript:` e DOCTYPE/ENTITY).
3. Nada é baixado de fontes sem licença clara — sem scraping de sites protegidos.
4. O hash sha256 de cada arquivo permite detectar mudanças de escudo em reimportações.

## Como adicionar um escudo manualmente

Coloque o arquivo em `assets/escudos/{slug}.svg` (ou `.png`/`.webp`) e rode
`npm run importar:escudos -- --liga=<liga> --forcar`. O arquivo local tem prioridade.
