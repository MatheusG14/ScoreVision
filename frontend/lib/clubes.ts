// ============================================
// ScoreVision - Registro de clubes brasileiros
// Usado pelo componente <Escudo> para resolver
// slug local, cores do fallback e sigla.
//
// Para adicionar um clube: inclua uma entrada em
// CLUBES e, se tiver o arquivo, salve o SVG em
// public/clubes/{slug}.svg
// ============================================

export interface Clube {
  slug: string;
  nome: string;
  sigla: string;
  /** Cores do escudo genérico (fallback) */
  cores: { primaria: string; secundaria: string };
  /** Caminho local do SVG em public/, se existir */
  escudoLocal?: string;
  /** Nomes alternativos para resolução por nome da API */
  aliases?: string[];
}

const c = (
  slug: string,
  nome: string,
  sigla: string,
  primaria: string,
  secundaria: string,
  aliases: string[] = []
): Clube => ({
  slug,
  nome,
  sigla,
  cores: { primaria, secundaria },
  escudoLocal: `/clubes/${slug}.svg`,
  aliases,
});

export const CLUBES: Clube[] = [
  // ---- Brasileirão Série A ----
  c('flamengo', 'Flamengo', 'FLA', '#C3281E', '#000000', ['CR Flamengo', 'Clube de Regatas do Flamengo']),
  c('palmeiras', 'Palmeiras', 'PAL', '#006437', '#FFFFFF', ['SE Palmeiras']),
  c('sao-paulo', 'São Paulo', 'SAO', '#FFFFFF', '#C8102E', ['Sao Paulo FC', 'São Paulo FC']),
  c('corinthians', 'Corinthians', 'COR', '#000000', '#FFFFFF', ['SC Corinthians', 'Corinthians Paulista']),
  c('santos', 'Santos', 'SAN', '#FFFFFF', '#000000', ['Santos FC']),
  c('fluminense', 'Fluminense', 'FLU', '#7A1E2B', '#22A7D9', ['Fluminense FC']),
  c('gremio', 'Grêmio', 'GRE', '#3D73A9', '#A71930', ['Gremio', 'Grêmio FBPA']),
  c('internacional', 'Internacional', 'INT', '#C8102E', '#FFFFFF', ['SC Internacional', 'Inter']),
  c('atletico-mineiro', 'Atlético Mineiro', 'CAM', '#000000', '#FFFFFF', ['Atletico Mineiro', 'Galo']),
  c('bahia', 'Bahia', 'BAH', '#005CA9', '#D71920', ['EC Bahia', 'Esporte Clube Bahia']),
  c('botafogo', 'Botafogo', 'BOT', '#000000', '#FFFFFF', ['Botafogo FR', 'Botafogo de Futebol e Regatas']),
  c('bragantino', 'Red Bull Bragantino', 'RBB', '#000000', '#E30613', ['Bragantino', 'Red Bull Bragantino SP']),
  c('cruzeiro', 'Cruzeiro', 'CRU', '#003DA5', '#FFFFFF', ['Cruzeiro EC']),
  c('vasco-da-gama', 'Vasco da Gama', 'VAS', '#000000', '#FFFFFF', ['CR Vasco da Gama', 'Vasco']),
  c('vitoria', 'Vitória', 'VIT', '#006235', '#C4122E', ['EC Vitória', 'Esporte Clube Vitória', 'Vitoria']),
  c('coritiba', 'Coritiba', 'CFC', '#006235', '#FFFFFF', ['Coritiba Foot Ball Club']),
  c('atletico-goianiense', 'Atlético Goianiense', 'ACG', '#000000', '#FFFFFF', ['Atletico Goianiense', 'Atlético-GO', 'Atletico GO']),
  c('mirassol', 'Mirassol', 'MIR', '#004B8D', '#FFFFFF', ['Mirassol FC']),
  c('chapecoense', 'Chapecoense', 'CHA', '#009B3A', '#000000', ['Chapecoense de Futebol']),
  c('juventude', 'Juventude', 'JUV', '#007A33', '#FFFFFF', ['EC Juventude']),

  // ---- Série B (principais) ----
  c('sport', 'Sport', 'SPT', '#D71920', '#000000', ['Sport Recife']),
  c('fortaleza', 'Fortaleza', 'FOR', '#003DA5', '#FFFFFF', ['Fortaleza EC', 'Fortaleza Esporte Clube']),
  c('goias', 'Goiás', 'GOI', '#00843D', '#FFFFFF', ['Goiás EC', 'Goias']),
  c('cuiaba', 'Cuiabá', 'CUI', '#00843D', '#FFDD00', ['Cuiabá EC', 'Cuiaba']),
  c('criciuma', 'Criciúma', 'CRI', '#005CA9', '#FFFFFF', ['Criciuma', 'Criciúma EC']),
  c('ponte-preta', 'Ponte Preta', 'PON', '#000000', '#FFFFFF', ['Ponte Preta Campinas']),
  c('vila-nova', 'Vila Nova', 'VNO', '#009B3A', '#FFFFFF', ['Vila Nova FC']),
  c('america-mineiro', 'América Mineiro', 'AME', '#005CA9', '#FFFFFF', ['America Mineiro']),
  c('athletic-clube', 'Athletic Club', 'ATH', '#005CA9', '#000000', ['Athletic', 'Athletic Club MG']),
  c('operario-pr', 'Operário-PR', 'OPE', '#000000', '#FFFFFF', ['Operario PR', 'Operario']),
  c('londrina', 'Londrina', 'LON', '#009B3A', '#000000', ['Londrina EC']),
  c('novorizontino', 'Novorizontino', 'NOV', '#000000', '#FFFFFF', ['Novorizontino FC']),
  c('sampaio-correa', 'Sampaio Corrêa', 'SAM', '#000000', '#FFFFFF', ['Sampaio Correa']),
  c('ceara', 'Ceará', 'CEA', '#005CA9', '#FFFFFF', ['Ceará SC', 'Ceara']),
  c('nautico', 'Náutico', 'NAU', '#C8102E', '#000000', ['Nautico']),
  c('sao-bernardo', 'São Bernardo', 'SBE', '#000000', '#FFFFFF', ['Sao Bernardo FC']),
  c('aventureiro', 'Aventureiro', 'AVA', '#009B3A', '#FFFFFF', ['Aventureiro SC']),

  // ---- Série C/D e estaduais principais ----
  c('volta-redonda', 'Volta Redonda', 'VRC', '#C8102E', '#000000', ['Volta Redonda FC']),
  c('brusque', 'Brusque', 'BRU', '#009B3A', '#000000', ['Brusque FC']),
  c('figueirense', 'Figueirense', 'FIG', '#000000', '#FFFFFF', ['Figueirense FC']),
  c('tombense', 'Tombense', 'TOM', '#000000', '#FFFFFF', ['Tombense FC']),
  c('ypiranga-rs', 'Ypiranga-RS', 'YPI', '#009B3A', '#000000', ['Ypiranga RS']),
  c('confiança', 'Confiança', 'CON', '#000000', '#FFFFFF', ['AA Confiança']),
  c('central', 'Central', 'CEN', '#000000', '#FFFFFF', ['Central CE']),
  c('ferroviaria', 'Ferroviária', 'FER', '#000000', '#FFFFFF', ['Ferroviaria SP']),
  c('ituano', 'Ituano', 'ITU', '#005CA9', '#FFFFFF', ['Ituano FC']),
  c('sao-caetano', 'São Caetano', 'SCA', '#000000', '#FFFFFF', ['Sao Caetano']),
];

// Índices para resolução rápida
const porSlug = new Map<string, Clube>();
const porNome = new Map<string, Clube>();
const porSigla = new Map<string, Clube>();

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

for (const clube of CLUBES) {
  porSlug.set(clube.slug, clube);
  porNome.set(norm(clube.nome), clube);
  porSigla.set(clube.sigla.toLowerCase(), clube);
  for (const alias of clube.aliases ?? []) {
    porNome.set(norm(alias), clube);
  }
}

export function getClubePorSlug(slug: string): Clube | undefined {
  return porSlug.get(slug.toLowerCase());
}

/**
 * Resolve um clube a partir do nome (e opcionalmente sigla/código)
 * retornado pela API. Tenta correspondência exata normalizada,
 * depois por prefixo/sigla.
 */
export function resolverClube(nome?: string, sigla?: string): Clube | undefined {
  if (sigla) {
    const porSig = porSigla.get(sigla.toLowerCase());
    if (porSig) return porSig;
  }
  if (!nome) return undefined;
  const n = norm(nome);
  const exato = porNome.get(n);
  if (exato) return exato;
  // correspondência parcial (ex.: "Flamengo RJ" → flamengo)
  for (const [chave, clube] of porNome) {
    if (n.includes(chave) || chave.includes(n)) return clube;
  }
  return undefined;
}

/** Iniciais para o escudo fallback (ex.: "São Paulo" → "SP") */
export function iniciais(nome: string): string {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 1) return palavras[0].slice(0, 2).toUpperCase();
  return palavras
    .slice(0, 3)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}
