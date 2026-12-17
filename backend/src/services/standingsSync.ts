// ============================================
// ScoreVision - Serviço de Classificação
// Busca a classificação real na API externa usando
// api_id + temporada vigente, persiste no banco e
// oferece fallback para o último dado salvo.
// ============================================

import pino from 'pino';
import * as footballApi from './footballApi';
import { getTeamByApiId } from '../db/models/teams';
import {
  getLeagueByApiId,
  getSeasonsByLeague,
  getOrCreateSeason,
} from '../db/models/leagues';
import { getStandings, upsertStanding } from '../db/models/statistics';
import { League, Season, Standing } from '../types';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

export type StatusClassificacao =
  | 'ok'          // dado fresco da API
  | 'stale'       // último dado salvo (API falhou)
  | 'empty'       // API respondeu sem classificação (ex.: mata-mata puro)
  | 'not_started' // temporada ainda não começou
  | 'plan_unavailable' // dado não coberto pelo plano da API
  | 'error';      // falha inesperada

export interface ClassificacaoResult {
  standings: (Standing & { team_name?: string; team_logo?: string; team_code?: string })[];
  meta: {
    status: StatusClassificacao;
    season?: number;
    seasonId?: number;
    updated_at?: string;
    source?: 'api' | 'db';
    message?: string;
  };
}

// Temporada vigente segundo o calendário da liga:
// ligas europeias viram o ano em julho/agosto; ligas do
// Brasil seguem o ano civil. Prefere league.season (vindo da API).
export function seasonYearForLeague(league: League, reference: Date = new Date()): number {
  if (league.season) return league.season;
  const year = reference.getFullYear();
  const month = reference.getMonth() + 1;
  const isBrazil = /brazil|brasil/i.test(league.country || '');
  // Entre janeiro e junho, competições europeias ainda estão na temporada do ano anterior
  if (month <= 6 && !isBrazil) return year - 1;
  return year;
}

// Formato da competição: tabela (liga), mata-mata (copas puras)
// ou mista (fase de liga + mata-mata, ex.: Champions e Libertadores)
export function formatoClassificacao(league: League): 'table' | 'knockout' | 'mixed' {
  const tipo = (league.type || '').toLowerCase();
  const nome = `${league.name} ${league.name_pt || ''}`.toLowerCase();
  const apiId = league.api_id;

  // Competições com fase de liga + mata-mata
  if (apiId === 2 || apiId === 3 || apiId === 128) return 'mixed'; // UCL, Liga Europa, Libertadores

  // Copas decididas em mata-mata (sem tabela)
  if (/copa do brasil|copa do mundo|world cup|copa del rey/i.test(nome)) return 'knockout';
  if (tipo === 'cup') return 'knockout';

  return 'table';
}

function classifyApiErrors(raw: any): 'plan' | 'error' | null {
  const errors = raw?.errors;
  if (!errors) return null;
  const text = JSON.stringify(errors).toLowerCase();
  if (/plan|subscription|request limit|rate|upgrade|endpoint/i.test(text)) return 'plan';
  return 'error';
}

// Busca na API externa e persiste no banco.
// Retorna 'ok' com linhas salvas, 'empty' quando a API não tem
// classificação para a temporada e 'error'/'plan' em falhas.
export async function fetchAndPersistStandings(
  league: League,
  year?: number
): Promise<{ status: 'ok' | 'empty' | 'error' | 'plan'; seasonYear: number; seasonRow?: Season; count: number }> {
  const seasonYear = year || seasonYearForLeague(league);
  const raw = await footballApi.getStandings(league.api_id, seasonYear);

  if (raw === null || raw === undefined) {
    return { status: 'error', seasonYear, count: 0 };
  }

  const planError = classifyApiErrors(raw);
  if (planError) {
    return { status: planError === 'plan' ? 'plan' : 'error', seasonYear, count: 0 };
  }

  const response = raw?.response;
  if (!Array.isArray(response) || response.length === 0) {
    return { status: 'empty', seasonYear, count: 0 };
  }

  // Localiza/cria a temporada interna antes de persistir
  const seasonRow = await getOrCreateSeason(league.id, seasonYear);
  let count = 0;

  for (const leagueData of response) {
    const groups = leagueData?.league?.standings;
    if (!Array.isArray(groups)) continue;

    // Competições podem ter mais de um grupo; todos são persistidos
    for (const group of groups) {
      if (!Array.isArray(group)) continue;
      for (const row of group) {
        const team = await getTeamByApiId(row?.team?.id);
        if (!team) continue; // time ainda não sincronizado — não inventa registro

        const all = row?.all || {};
        const home = row?.home || {};
        const away = row?.away || {};
        // Normaliza o form da API (W/D/L) para o padrão interno pt-BR (V/E/D)
        const form = typeof row?.form === 'string'
          ? row.form.replace(/[^A-Za-z]/g, '').toUpperCase()
              .split('').map((c: string) => (c === 'W' ? 'V' : c === 'L' ? 'D' : c === 'D' ? 'E' : c))
              .join('')
          : '';

        await upsertStanding({
          league_id: league.id,
          season_id: seasonRow.id,
          team_id: team.id,
          position: row?.rank ?? 0,
          played: all.played ?? 0,
          won: all.win ?? 0,
          draw: all.draw ?? 0,
          lost: all.lose ?? 0,
          goals_for: all.goals?.for ?? 0,
          goals_against: all.goals?.against ?? 0,
          points: all.points ?? 0,
          form,
          home_played: home.played ?? 0,
          home_won: home.win ?? 0,
          home_draw: home.draw ?? 0,
          home_lost: home.lose ?? 0,
          home_goals_for: home.goals?.for ?? 0,
          home_goals_against: home.goals?.against ?? 0,
          away_played: away.played ?? 0,
          away_won: away.win ?? 0,
          away_draw: away.draw ?? 0,
          away_lost: away.lose ?? 0,
          away_goals_for: away.goals?.for ?? 0,
          away_goals_against: away.goals?.against ?? 0,
        });
        count++;
      }
    }
  }

  logger.info({ leagueId: league.id, apiId: league.api_id, seasonYear, count }, 'Classificação sincronizada sob demanda');
  return { status: 'ok', seasonYear, seasonRow, count };
}

// Último dado salvo no banco (qualquer temporada), com data de atualização.
// Usado como fallback quando a API falha.
export async function getLastSavedStandings(
  league: League
): Promise<{ standings: ClassificacaoResult['standings']; season?: Season; updatedAt?: string } | null> {
  const seasons = await getSeasonsByLeague(league.id);
  for (const season of seasons) {
    const rows = await getStandings(league.id, season.id);
    if (rows.length > 0) {
      const updatedAt = rows.reduce<string | undefined>((acc, r: any) => {
        const d = r.updated_at ? new Date(r.updated_at).toISOString() : undefined;
        return d && (!acc || d > acc) ? d : acc;
      }, undefined);
      return { standings: rows, season, updatedAt };
    }
  }
  return null;
}

// Resolve a classificação completa de uma liga:
// tenta a API (e persiste), cai para o último dado salvo.
export async function resolveClassificacao(
  league: League,
  requestedYear?: number
): Promise<ClassificacaoResult> {
  const seasonYear = requestedYear || seasonYearForLeague(league);
  const formato = formatoClassificacao(league);

  try {
    const fresh = await fetchAndPersistStandings(league, seasonYear);

    if (fresh.status === 'ok' && fresh.seasonRow) {
      const rows = await getStandings(league.id, fresh.seasonRow.id);
      if (rows.length > 0) {
        return {
          standings: rows,
          meta: {
            status: 'ok',
            season: seasonYear,
            seasonId: fresh.seasonRow.id,
            updated_at: new Date().toISOString(),
            source: 'api',
          },
        };
      }
    }

    if (fresh.status === 'ok') {
      // API respondeu, mas nenhum time estava sincronizado no banco:
      // equivale a "sem dados" em vez de erro
      const saved = await getLastSavedStandings(league);
      return {
        standings: saved?.standings ?? [],
        meta: {
          status: saved ? 'stale' : 'empty',
          season: saved?.season?.year ?? seasonYear,
          updated_at: saved?.updatedAt,
          source: saved ? 'db' : undefined,
          message: saved
            ? 'Times da temporada ainda não sincronizados; exibindo último dado salvo.'
            : 'Times da temporada ainda não sincronizados no banco de dados.',
        },
      };
    }

    if (fresh.status === 'empty') {
      // Temporada pode não ter começado ainda
      const seasons = await getSeasonsByLeague(league.id);
      const target = seasons.find((s) => s.year === seasonYear);
      const startDate = target?.start_date ? new Date(target.start_date) : null;
      const notStarted = startDate ? startDate.getTime() > Date.now() : seasonYear > new Date().getFullYear();

      const saved = await getLastSavedStandings(league);
      if (saved) {
        return {
          standings: saved.standings,
          meta: {
            status: 'stale',
            season: saved.season?.year,
            updated_at: saved.updatedAt,
            source: 'db',
            message: 'Exibindo última classificação salva; API sem dados para a temporada atual',
          },
        };
      }

      return {
        standings: [],
        meta: {
          status: notStarted ? 'not_started' : 'empty',
          season: seasonYear,
          message: notStarted
            ? 'A temporada ainda não foi iniciada.'
            : formato === 'knockout'
              ? 'Competição decidida em mata-mata; o chaveamento é exibido nesta seção.'
              : 'A API não retornou classificação para esta temporada.',
        },
      };
    }

    // 'error' ou 'plan': tenta o último dado salvo
    const saved = await getLastSavedStandings(league);
    if (saved) {
      return {
        standings: saved.standings,
        meta: {
          status: 'stale',
          season: saved.season?.year,
          updated_at: saved.updatedAt,
          source: 'db',
          message:
            fresh.status === 'plan'
              ? 'Classificação indisponível no plano atual da API; exibindo último dado salvo.'
              : 'API de futebol indisponível; exibindo último dado salvo.',
        },
      };
    }

    return {
      standings: [],
      meta: {
        status: fresh.status === 'plan' ? 'plan_unavailable' : 'error',
        season: seasonYear,
        message:
          fresh.status === 'plan'
            ? 'Este campeonato não está disponível no plano atual da API de dados.'
            : 'Não foi possível consultar a API de futebol.',
      },
    };
  } catch (err) {
    logger.error({ err, leagueId: league.id }, 'Erro ao resolver classificação');
    const saved = await getLastSavedStandings(league).catch(() => null);
    if (saved) {
      return {
        standings: saved.standings,
        meta: {
          status: 'stale',
          season: saved.season?.year,
          updated_at: saved.updatedAt,
          source: 'db',
          message: 'API de futebol indisponível; exibindo último dado salvo.',
        },
      };
    }
    return {
      standings: [],
      meta: { status: 'error', season: seasonYear, message: 'Erro ao buscar classificação.' },
    };
  }
}

// Atalho para o syncWorker: resolve a liga interna a partir do api_id
export async function syncStandingsForApiLeague(apiLeagueId: number, year?: number): Promise<number> {
  const league = await getLeagueByApiId(apiLeagueId);
  if (!league) return 0;
  const result = await fetchAndPersistStandings(league, year || league.season);
  return result.status === 'ok' ? result.count : 0;
}
