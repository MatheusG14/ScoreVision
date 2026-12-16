// ============================================
// ScoreVision - Provedor API-Football
// Implementa SportsProvider sobre o cliente
// footballApi existente, com cache normalizado
// e fallback para dados em cache (stale).
// ============================================

import pino from 'pino';
import { getJSON, setJSON } from '../db/redis';
import {
  getFixturesByDate,
  getLiveFixtures,
  getFixtureById,
  getFixtureEvents,
  getFixtureStatistics,
  getFixtureLineups,
  getStandings,
} from '../services/footballApi';
import {
  normalizeEvents,
  normalizeFixtures,
  normalizeFixture,
  normalizeLineups,
  normalizeStandings,
  normalizeStatistics,
} from './normalize';
import {
  ClassificacaoNormalizada,
  EscalacaoNormalizada,
  EstatisticaNormalizada,
  EventoNormalizado,
  JogoNormalizado,
  ResultadoProvedor,
  SportsProvider,
} from './types';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

// TTLs (segundos) por tipo de dado — alinhados à cota do plano gratuito
const TTL_AO_VIVO = parseInt(process.env.CACHE_LIVE_TTL || '15');
const TTL_PARTIDA = parseInt(process.env.CACHE_MATCH_TTL || '60');
const TTL_ESTATICO = parseInt(process.env.CACHE_STATIC_TTL || '3600');
const TTL_CLASSIFICACAO = parseInt(process.env.CACHE_STANDINGS_TTL || '300');
const TTL_BACKUP = 60 * 60 * 24; // 24h — último dado conhecido para fallback

const PREFIXO = 'provider:';

/**
 * Executa uma chamada ao provedor com cache de resultado normalizado
 * e fallback para o último dado bom (backup de 24h).
 */
async function executar<T>(
  chave: string,
  ttl: number,
  buscar: () => Promise<any>,
  normalizar: (raw: any) => T
): Promise<ResultadoProvedor<T>> {
  const cacheKey = `${PREFIXO}${chave}`;
  const backupKey = `${cacheKey}:backup`;

  // 1. Cache fresco
  const fresco = await getJSON<T>(cacheKey);
  if (fresco !== null) {
    return { dados: fresco, stale: false };
  }

  try {
    const bruto = await buscar();
    if (bruto === null || bruto === undefined) {
      throw new Error('API externa retornou vazio');
    }
    const dados = normalizar(bruto);

    await setJSON(cacheKey, dados, ttl);
    await setJSON(backupKey, dados, TTL_BACKUP);

    return { dados, stale: false };
  } catch (err) {
    logger.warn({ err, chave }, 'Falha ao buscar dados do provedor; tentando backup');
    const backup = await getJSON<T>(backupKey);
    if (backup !== null) {
      return { dados: backup, stale: true, erro: 'dados em cache (API indisponível)' };
    }
    return { dados: null, stale: false, erro: 'falha ao consultar a API de futebol' };
  }
}

// --------------------------------------------
// Provedor API-Football
// --------------------------------------------

export const apiFootballProvider: SportsProvider = {
  getJogosAoVivo() {
    return executar<JogoNormalizado[]>(
      'jogos:ao-vivo',
      TTL_AO_VIVO,
      () => getLiveFixtures(),
      normalizeFixtures
    );
  },

  getJogosPorData(data: string) {
    return executar<JogoNormalizado[]>(
      `jogos:data:${data}`,
      TTL_PARTIDA,
      () => getFixturesByDate(data),
      normalizeFixtures
    );
  },

  getDetalhesJogo(id: number) {
    return executar<JogoNormalizado>(
      `jogo:${id}`,
      TTL_PARTIDA,
      () => getFixtureById(id),
      (raw) => {
        const fixture = raw?.response?.[0];
        if (!fixture) throw new Error('partida não encontrada');
        return normalizeFixture(fixture);
      }
    );
  },

  getEventos(id: number) {
    return executar<EventoNormalizado[]>(
      `jogo:${id}:eventos`,
      TTL_PARTIDA,
      () => getFixtureEvents(id),
      normalizeEvents
    );
  },

  getEstatisticas(id: number) {
    return executar<EstatisticaNormalizada[]>(
      `jogo:${id}:estatisticas`,
      TTL_PARTIDA,
      () => getFixtureStatistics(id),
      normalizeStatistics
    );
  },

  getEscalacoes(id: number) {
    return executar<EscalacaoNormalizada[]>(
      `jogo:${id}:escalacoes`,
      TTL_ESTATICO,
      () => getFixtureLineups(id),
      normalizeLineups
    );
  },

  getClassificacao(campeonatoId: number, temporada?: number) {
    // A API exige temporada; quando ausente, busca as temporadas do campeonato
    const resolverTemporada = async (): Promise<number> => {
      if (temporada) return temporada;
      // Fallback: temporada atual (ano) — a rota valida e o syncWorker mantém dados
      return new Date().getFullYear();
    };

    return executar<ClassificacaoNormalizada[]>(
      `classificacao:${campeonatoId}:${temporada ?? 'atual'}`,
      TTL_CLASSIFICACAO,
      async () => {
        const season = await resolverTemporada();
        return getStandings(campeonatoId, season);
      },
      normalizeStandings
    );
  },
};

export default apiFootballProvider;
