// ============================================
// ScoreVision - Cliente da API de Futebol (API-Football)
// ============================================

import pino from 'pino';
import { getJSON, setJSON, delPattern } from '../db/redis';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss Z',
      ignore: 'pid,hostname',
    },
  } : undefined,
});

const API_BASE_URL = process.env.FOOTBALL_API_BASE_URL || 'https://v3.football.api-sports.io';
const API_HOST = process.env.FOOTBALL_API_HOST || 'v3.football.api-sports.io';
const API_KEY = process.env.FOOTBALL_API_KEY || '';

// Configuração de rate limiting
const REQUESTS_PER_MINUTE = parseInt(process.env.FOOTBALL_API_REQUESTS_PER_MINUTE || '50');
const REQUESTS_PER_DAY = parseInt(process.env.FOOTBALL_API_REQUESTS_PER_DAY || '100');
const REQUEST_TIMEOUT_MS = 10000; // 10 segundos de timeout

// Contadores para rate limiting
let minuteRequestCount = 0;
let dayRequestCount = 0;
let lastMinuteReset = Date.now();
let lastDayReset = Date.now();

// Verificar rate limiting
function checkRateLimit(): boolean {
  const now = Date.now();

  // Reset contador por minuto
  if (now - lastMinuteReset > 60000) {
    minuteRequestCount = 0;
    lastMinuteReset = now;
  }

  // Reset contador por dia
  if (now - lastDayReset > 86400000) {
    dayRequestCount = 0;
    lastDayReset = now;
  }

  if (minuteRequestCount >= REQUESTS_PER_MINUTE) {
    logger.warn({ minuteRequestCount }, 'Rate limit por minuto atingido');
    return false;
  }

  if (dayRequestCount >= REQUESTS_PER_DAY) {
    logger.warn({ dayRequestCount }, 'Rate limit por dia atingido');
    return false;
  }

  return true;
}

// Fazer fetch com timeout e retentativas
async function fetchWithRetry(url: string, options: RequestInit, retries: number = 2): Promise<Response> {
  let lastError: any = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
        return response;
      }

      // Se for rate limited (429) ou erro 5xx, tentar novamente
      if (attempt < retries) {
        const delay = Math.pow(2, attempt) * 1000;
        logger.warn({ attempt, delay, status: response.status }, 'Tentativa de requisição falhou, aguardando...');
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        return response;
      }
    } catch (error: any) {
      clearTimeout(timeoutId);
      lastError = error;
      if (attempt < retries) {
        const delay = Math.pow(2, attempt) * 1000;
        logger.warn({ attempt, delay, error: error.message }, 'Exceção na chamada da API, aguardando retentativa...');
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Falha na requisição após retentativas');
}

// Função genérica para fazer requisições à API
async function fetchFromAPI<T = any>(
  endpoint: string,
  params: Record<string, any> = {},
  cacheKey?: string,
  cacheTTL?: number
): Promise<T | null> {
  // 1. Verificar cache primeiro
  if (cacheKey) {
    const cached = await getJSON<T>(cacheKey);
    if (cached) {
      logger.debug({ cacheKey }, 'Retornando dados do cache');
      return cached;
    }
  }

  // 2. Verificar rate limiting
  if (!checkRateLimit()) {
    logger.warn('Rate limit atingido, tentando retornar dados expirados ou aguardando...');
    if (cacheKey) {
      const fallbackCached = await getJSON<T>(cacheKey);
      if (fallbackCached) return fallbackCached;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  // Construir URL com parâmetros
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, String(value));
    }
  });

  try {
    minuteRequestCount++;
    dayRequestCount++;

    logger.info({ endpoint, params, minuteRequestCount, dayRequestCount }, 'Fazendo requisição à API de futebol');

    // Headers compatíveis tanto com API-Sports direta (x-apisports-key) quanto RapidAPI (x-rapidapi-key/host)
    const headers: Record<string, string> = {
      'x-apisports-key': API_KEY,
      'x-rapidapi-key': API_KEY,
      'x-rapidapi-host': API_HOST,
    };

    const response = await fetchWithRetry(url.toString(), { headers });

    if (!response.ok) {
      logger.error({ status: response.status, endpoint }, 'Erro retornado pela API de futebol');
      // Fallback para cache existente se disponível
      if (cacheKey) {
        return await getJSON<T>(cacheKey);
      }
      return null;
    }

    const data = await response.json() as T;

    // Salvar no cache
    if (cacheKey && cacheTTL) {
      await setJSON(cacheKey, data, cacheTTL);
    }

    return data;
  } catch (error) {
    logger.error({ error, endpoint }, 'Erro de conexão ao fazer requisição à API de futebol');
    // Fallback: tentar retornar o cache caso haja falha de conexão/timeout
    if (cacheKey) {
      const fallback = await getJSON<T>(cacheKey);
      if (fallback) {
        logger.info({ cacheKey }, 'Retornando dados de fallback do cache devido a erro externo');
        return fallback;
      }
    }
    return null;
  }
}

// ============================================
// Funções da API de Futebol
// ============================================

// Buscar partidas por data
export async function getFixturesByDate(date: string): Promise<any> {
  const cacheKey = `fixtures:${date}`;
  return await fetchFromAPI('/fixtures', { date }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar partidas ao vivo
export async function getLiveFixtures(): Promise<any> {
  const cacheKey = 'fixtures:live';
  return await fetchFromAPI('/fixtures', { live: 'all' }, cacheKey, parseInt(process.env.CACHE_LIVE_TTL || '15'));
}

// Buscar partida por ID
export async function getFixtureById(id: number): Promise<any> {
  const cacheKey = `fixture:${id}`;
  return await fetchFromAPI('/fixtures', { id }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar estatísticas de uma partida
export async function getFixtureStatistics(id: number): Promise<any> {
  const cacheKey = `fixture:${id}:statistics`;
  return await fetchFromAPI('/fixtures/statistics', { fixture: id }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar eventos de uma partida
export async function getFixtureEvents(id: number): Promise<any> {
  const cacheKey = `fixture:${id}:events`;
  return await fetchFromAPI('/fixtures/events', { fixture: id }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar escalações de uma partida
export async function getFixtureLineups(id: number): Promise<any> {
  const cacheKey = `fixture:${id}:lineups`;
  return await fetchFromAPI('/fixtures/lineups', { fixture: id }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar jogadores de uma partida
export async function getFixturePlayers(id: number): Promise<any> {
  const cacheKey = `fixture:${id}:players`;
  return await fetchFromAPI('/fixtures/players', { fixture: id }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Buscar campeonatos
export async function getLeagues(): Promise<any> {
  const cacheKey = 'leagues';
  return await fetchFromAPI('/leagues', {}, cacheKey, parseInt(process.env.CACHE_LEAGUES_TTL || '86400'));
}

// Buscar campeonato por ID
export async function getLeagueById(id: number): Promise<any> {
  const cacheKey = `league:${id}`;
  return await fetchFromAPI('/leagues', { id }, cacheKey, parseInt(process.env.CACHE_LEAGUES_TTL || '86400'));
}

// Buscar temporada de um campeonato
export async function getLeagueSeasons(id: number): Promise<any> {
  const cacheKey = `league:${id}:seasons`;
  return await fetchFromAPI('/leagues/seasons', { league: id }, cacheKey, parseInt(process.env.CACHE_LEAGUES_TTL || '86400'));
}

// Buscar classificação
export async function getStandings(league: number, season: number): Promise<any> {
  const cacheKey = `standings:${league}:${season}`;
  return await fetchFromAPI('/standings', { league, season }, cacheKey, parseInt(process.env.CACHE_STANDINGS_TTL || '300'));
}

// Buscar artilheiros
export async function getTopScorers(league: number, season: number): Promise<any> {
  const cacheKey = `topscorers:${league}:${season}`;
  return await fetchFromAPI('/players/topscorers', { league, season }, cacheKey, parseInt(process.env.CACHE_STANDINGS_TTL || '300'));
}

// Buscar times
export async function getTeams(league?: number, season?: number): Promise<any> {
  const cacheKey = league && season ? `teams:${league}:${season}` : 'teams';
  return await fetchFromAPI('/teams', { league, season }, cacheKey, parseInt(process.env.CACHE_TEAMS_TTL || '3600'));
}

// Buscar time por ID
export async function getTeamById(id: number): Promise<any> {
  const cacheKey = `team:${id}`;
  return await fetchFromAPI('/teams', { id }, cacheKey, parseInt(process.env.CACHE_TEAMS_TTL || '3600'));
}

// Buscar jogadores de um time
export async function getTeamPlayers(team: number, season: number): Promise<any> {
  const cacheKey = `team:${team}:players:${season}`;
  return await fetchFromAPI('/players', { team, season }, cacheKey, parseInt(process.env.CACHE_PLAYERS_TTL || '3600'));
}

// Buscar estatísticas de um time
export async function getTeamStatistics(team: number, league: number, season: number): Promise<any> {
  const cacheKey = `team:${team}:stats:${league}:${season}`;
  return await fetchFromAPI('/teams/statistics', { team, league, season }, cacheKey, parseInt(process.env.CACHE_TEAMS_TTL || '3600'));
}

// Buscar jogador por ID
export async function getPlayerById(id: number): Promise<any> {
  const cacheKey = `player:${id}`;
  return await fetchFromAPI('/players', { id }, cacheKey, parseInt(process.env.CACHE_PLAYERS_TTL || '3600'));
}

// Buscar estatísticas de um jogador
export async function getPlayerStatistics(id: number, season: number, league: number): Promise<any> {
  const cacheKey = `player:${id}:stats:${season}:${league}`;
  return await fetchFromAPI('/players/statistics', { id, season, league }, cacheKey, parseInt(process.env.CACHE_PLAYERS_TTL || '3600'));
}

// Buscar confronto direto (H2H)
export async function getHeadToHead(h2h: string): Promise<any> {
  const cacheKey = `h2h:${h2h}`;
  return await fetchFromAPI('/fixtures/headtohead', { h2h }, cacheKey, parseInt(process.env.CACHE_MATCHES_TTL || '30'));
}

// Limpar cache
export async function clearCache(pattern: string): Promise<void> {
  await delPattern(pattern);
  logger.info({ pattern }, 'Cache limpo');
}

// Obter contadores de rate limiting
export function getRateLimitStats() {
  return {
    minuteRequestCount,
    dayRequestCount,
    minuteLimit: REQUESTS_PER_MINUTE,
    dayLimit: REQUESTS_PER_DAY,
    minuteRemaining: Math.max(0, REQUESTS_PER_MINUTE - minuteRequestCount),
    dayRemaining: Math.max(0, REQUESTS_PER_DAY - dayRequestCount),
  };
}
