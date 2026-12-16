// ============================================
// ScoreVision - Normalizador API-Football → Modelo único
// Converte o formato bruto da API-Football nos
// modelos normalizados consumidos pelas rotas.
// ============================================

import {
  ClassificacaoNormalizada,
  EscalacaoNormalizada,
  EstatisticaNormalizada,
  EventoNormalizado,
  JogoNormalizado,
  StatusJogo,
  TimeClassificacao,
  TimeNormalizado,
  TipoEvento,
} from './types';

// --------------------------------------------
// Helpers internos
// --------------------------------------------

function toTime(raw: any): TimeNormalizado {
  return {
    id: raw?.id ?? 0,
    nome: raw?.name ?? 'Desconhecido',
    sigla: raw?.code || raw?.short_name || undefined,
    logo: raw?.logo || undefined,
  };
}

/** Mapeia o status curto da API-Football para o modelo interno */
function mapStatus(short?: string): StatusJogo {
  switch (short) {
    case '1H':
    case '2H':
    case 'ET':
    case 'BT':
    case 'LIVE':
      return 'AO_VIVO';
    case 'HT':
    case 'INT':
      return 'INTERVALO';
    case 'FT':
    case 'AET':
    case 'PEN':
      return 'FINALIZADO';
    case 'NS':
    case 'TBD':
      return 'AGENDADO';
    case 'PST':
    case 'SUSP':
      return 'SUSPENSO';
    case 'AWD':
      return 'ADIADO';
    case 'CANC':
    case 'ABD':
    case 'WO':
      return 'CANCELADO';
    default:
      return 'OUTRO';
  }
}

// --------------------------------------------
// Partidas (fixtures)
// --------------------------------------------

/** Normaliza um objeto `fixture` da API-Football */
export function normalizeFixture(raw: any): JogoNormalizado {
  return {
    id: raw?.fixture?.id ?? 0,
    campeonatoId: raw?.league?.id ?? 0,
    campeonatoNome: raw?.league?.name || undefined,
    campeonatoLogo: raw?.league?.logo || undefined,
    data: raw?.fixture?.date ?? new Date().toISOString(),
    status: mapStatus(raw?.fixture?.status?.short),
    minuto: raw?.fixture?.status?.elapsed ?? undefined,
    minutoExtra: raw?.fixture?.status?.extra ?? undefined,
    placarCasa: raw?.goals?.home ?? null,
    placarFora: raw?.goals?.away ?? null,
    casa: toTime(raw?.teams?.home),
    fora: toTime(raw?.teams?.away),
    estadio: raw?.fixture?.venue?.name || undefined,
    cidade: raw?.fixture?.venue?.city || undefined,
    rodada: raw?.league?.round || undefined,
    temporada: raw?.league?.season ?? undefined,
  };
}

/** Normaliza a resposta de /fixtures (lista de partidas) */
export function normalizeFixtures(response: any): JogoNormalizado[] {
  const list = response?.response;
  if (!Array.isArray(list)) return [];
  return list.map(normalizeFixture).filter((j) => j.id > 0);
}

// --------------------------------------------
// Eventos
// --------------------------------------------

function mapEventType(type?: string, detail?: string): TipoEvento {
  const t = (type || '').toLowerCase();
  const d = (detail || '').toLowerCase();

  if (t === 'goal') {
    if (d.includes('own')) return 'GOL_CONTRA';
    if (d.includes('penalty') || d.includes('penalt')) return 'PENALTI';
    return 'GOL';
  }
  if (t === 'card') {
    return d.includes('red') ? 'CARTAO_VERMELHO' : 'CARTAO_AMARELO';
  }
  if (t === 'subst' || t === 'substitution') return 'SUBSTITUICAO';
  if (t === 'var') return 'VAR';
  return 'OUTRO';
}

export function normalizeEvents(response: any): EventoNormalizado[] {
  const list = response?.response;
  if (!Array.isArray(list)) return [];

  return list
    .map((e: any, idx: number): EventoNormalizado => ({
      id: idx, // API-Football não retorna id de evento; índice é estável dentro da resposta
      tipo: mapEventType(e?.type, e?.detail),
      minuto: e?.time?.elapsed ?? 0,
      minutoExtra: e?.time?.extra ?? undefined,
      timeId: e?.team?.id ?? 0,
      timeNome: e?.team?.name || undefined,
      timeLogo: e?.team?.logo || undefined,
      jogador: e?.player?.name || undefined,
      jogadorId: e?.player?.id ?? undefined,
      assistente: e?.assist?.name || undefined,
      detalhe: e?.detail || e?.type || undefined,
    }))
    .sort((a, b) => a.minuto - b.minuto || (a.minutoExtra ?? 0) - (b.minutoExtra ?? 0));
}

// --------------------------------------------
// Estatísticas
// --------------------------------------------

/** Traduz o nome do tipo de estatística da API para PT-BR + chave estável */
const STATS_MAP: Record<string, { nome: string; chave: string }> = {
  'ball possession': { nome: 'Posse de bola', chave: 'posse' },
  'total shots': { nome: 'Finalizações', chave: 'finalizacoes' },
  'shots on goal': { nome: 'Chutes no gol', chave: 'chutes_no_gol' },
  'shots off goal': { nome: 'Chutes fora do gol', chave: 'chutes_fora' },
  'blocked shots': { nome: 'Chutes bloqueados', chave: 'chutes_bloqueados' },
  'shots insidebox': { nome: 'Chutes dentro da área', chave: 'chutes_dentro_area' },
  'shots outsidebox': { nome: 'Chutes fora da área', chave: 'chutes_fora_area' },
  'total passes': { nome: 'Passes', chave: 'passes' },
  'accurate passes': { nome: 'Passes certos', chave: 'passes_certos' },
  'passes %': { nome: 'Precisão de passes', chave: 'precisao_passes' },
  fouls: { nome: 'Faltas', chave: 'faltas' },
  corners: { nome: 'Escanteios', chave: 'escanteios' },
  offsides: { nome: 'Impedimentos', chave: 'impedimentos' },
  'yellow cards': { nome: 'Cartões amarelos', chave: 'amarelos' },
  'red cards': { nome: 'Cartões vermelhos', chave: 'vermelhos' },
  'goalkeeper saves': { nome: 'Defesas do goleiro', chave: 'defesas' },
  'total shots on goal': { nome: 'Chutes no gol', chave: 'chutes_no_gol' },
};

function parseStatValue(value: any): number | string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  const str = String(value);
  // "55%" → 55
  const pct = str.match(/^([\d.]+)%$/);
  if (pct) return parseFloat(pct[1]);
  const num = parseFloat(str);
  return isNaN(num) ? str : num;
}

/** Normaliza /fixtures/statistics → pares casa/fora por categoria */
export function normalizeStatistics(response: any): EstatisticaNormalizada[] {
  const list = response?.response;
  if (!Array.isArray(list)) return [];

  // A API retorna um objeto por time; cada um tem `statistics` com type/value
  const porTime: Record<number, Record<string, any>> = {};
  for (const entry of list) {
    const teamId = entry?.team?.id;
    if (teamId == null) continue;
    porTime[teamId] = {};
    for (const stat of entry?.statistics || []) {
      porTime[teamId][(stat?.type || '').toLowerCase()] = stat?.value;
    }
  }

  const teamIds = Object.keys(porTime).map(Number);
  if (teamIds.length < 2) return [];

  const [casaId, foraId] = teamIds;
  const tipos = new Set([
    ...Object.keys(porTime[casaId] || {}),
    ...Object.keys(porTime[foraId] || {}),
  ]);

  const resultado: EstatisticaNormalizada[] = [];
  for (const tipo of tipos) {
    const meta = STATS_MAP[tipo] || {
      nome: tipo.replace(/\b\w/g, (c) => c.toUpperCase()),
      chave: tipo.replace(/[^a-z0-9]+/gi, '_'),
    };
    resultado.push({
      nome: meta.nome,
      chave: meta.chave,
      casa: parseStatValue(porTime[casaId]?.[tipo]),
      fora: parseStatValue(porTime[foraId]?.[tipo]),
    });
  }

  // Ordem estável: posse primeiro, depois as mais relevantes
  const ordem = [
    'posse', 'finalizacoes', 'chutes_no_gol', 'chutes_fora', 'chutes_bloqueados',
    'passes', 'precisao_passes', 'escanteios', 'faltas', 'impedimentos',
    'amarelos', 'vermelhos', 'defesas',
  ];
  resultado.sort((a, b) => {
    const ia = ordem.indexOf(a.chave);
    const ib = ordem.indexOf(b.chave);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  return resultado;
}

// --------------------------------------------
// Escalações
// --------------------------------------------

function toJogadorEscalacao(raw: any): import('./types').JogadorEscalacao {
  return {
    numero: raw?.player?.number ?? undefined,
    nome: raw?.player?.name ?? 'Desconhecido',
    posicao: raw?.player?.pos ?? raw?.position ?? undefined,
    posicaoGrid:
      raw?.player_grid && typeof raw.player_grid === 'string'
        ? { linha: 0, coluna: 0 } // grade textual "x:y" tratada no front se necessário
        : undefined,
  };
}

export function normalizeLineups(response: any): EscalacaoNormalizada[] {
  const list = response?.response;
  if (!Array.isArray(list)) return [];

  return list.map((entry: any) => ({
    timeId: entry?.team?.id ?? 0,
    timeNome: entry?.team?.name || undefined,
    timeLogo: entry?.team?.logo || undefined,
    formacao: entry?.formation || undefined,
    tecnico: entry?.coach?.name || undefined,
    titulares: (entry?.startXI || []).map(toJogadorEscalacao),
    reservas: (entry?.substitutes || []).map(toJogadorEscalacao),
  }));
}

// --------------------------------------------
// Classificação
// --------------------------------------------

export function normalizeStandings(response: any): ClassificacaoNormalizada[] {
  const list = response?.response;
  if (!Array.isArray(list)) return [];

  return list.map((block: any) => ({
    campeonatoId: block?.league?.id ?? 0,
    campeonatoNome: block?.league?.name || undefined,
    temporada: block?.league?.season ?? undefined,
    times: (block?.standings?.[0] || []).map((row: any): TimeClassificacao => {
      const all = row?.all || {};
      const played = all.played ?? 0;
      const points = all.points ?? 0;
      return {
        posicao: row?.rank ?? 0,
        time: toTime(row?.team),
        jogos: played,
        vitorias: all.win ?? 0,
        empates: all.draw ?? 0,
        derrotas: all.lose ?? 0,
        golsPro: all.goals?.for ?? 0,
        golsContra: all.goals?.against ?? 0,
        saldoGols: (all.goals?.for ?? 0) - (all.goals?.against ?? 0),
        pontos: points,
        aproveitamento: played > 0 ? Math.round((points / (played * 3)) * 100) : 0,
      };
    }),
  }));
}
