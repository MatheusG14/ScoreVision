// ============================================
// ScoreVision - Modelo de Partidas
// ============================================

import { query, queryOne } from '../connection';
import { Match } from '../../types';

// Buscar partidas por data no fuso de São Paulo
export async function getMatchesByDate(date: string): Promise<Match[]> {
  const queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE DATE(m.scheduled_date AT TIME ZONE 'America/Sao_Paulo') = $1
    ORDER BY m.scheduled_date ASC
  `;
  return await query<Match>(queryText, [date]);
}

// Buscar partidas ao vivo
export async function getLiveMatches(): Promise<Match[]> {
  const queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE m.status IN ('LIVE', 'HT')
    ORDER BY m.scheduled_date ASC
  `;
  return await query<Match>(queryText);
}

// Buscar partidas finalizadas
export async function getFinishedMatches(date: string): Promise<Match[]> {
  const queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE m.status = 'FT'
      AND DATE(COALESCE(m.finished_date, m.scheduled_date) AT TIME ZONE 'America/Sao_Paulo') = $1
    ORDER BY COALESCE(m.finished_date, m.scheduled_date) DESC
  `;
  return await query<Match>(queryText, [date]);
}

// Buscar partidas agendadas
export async function getUpcomingMatches(date: string): Promise<Match[]> {
  const queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE m.status = 'NS'
      AND DATE(m.scheduled_date AT TIME ZONE 'America/Sao_Paulo') = $1
    ORDER BY m.scheduled_date ASC
  `;
  return await query<Match>(queryText, [date]);
}

// Buscar partida por ID
export async function getMatchById(id: number): Promise<Match | null> {
  const queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE m.id = $1
  `;
  return await queryOne<Match>(queryText, [id]);
}

// Buscar partida por API ID
export async function getMatchByApiId(apiId: number): Promise<Match | null> {
  const queryText = `
    SELECT * FROM matches WHERE api_id = $1
  `;
  return await queryOne<Match>(queryText, [apiId]);
}

// Criar nova partida
export async function createMatch(data: Partial<Match>): Promise<Match> {
  const queryText = `
    INSERT INTO matches (
      api_id, league_id, season_id, home_team_id, away_team_id,
      home_score, away_score, status, scheduled_date, stadium, referee
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;
  const params = [
    data.api_id,
    data.league_id,
    data.season_id,
    data.home_team_id,
    data.away_team_id,
    data.home_score || 0,
    data.away_score || 0,
    data.status || 'NS',
    data.scheduled_date,
    data.stadium,
    data.referee,
  ];
  return (await query<Match>(queryText, params))[0];
}

// Atualizar partida
export async function updateMatch(id: number, data: Partial<Match>): Promise<Match | null> {
  const updates: string[] = [];
  const params: any[] = [id];
  let paramIndex = 2;

  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && key !== 'id' && key !== 'created_at') {
      updates.push(`${key} = $${paramIndex}`);
      params.push(value);
      paramIndex++;
    }
  });

  if (updates.length === 0) return null;

  const queryText = `
    UPDATE matches
    SET ${updates.join(', ')}
    WHERE id = $1
    RETURNING *
  `;
  return await queryOne<Match>(queryText, params);
}

// Atualizar placar e status de partida ao vivo
export async function updateLiveMatch(
  apiId: number,
  homeScore: number,
  awayScore: number,
  minute: number,
  status: string
): Promise<Match | null> {
  const queryText = `
    UPDATE matches
    SET
      home_score = $1,
      away_score = $2,
      minute = $3,
      elapsed_time = $3,
      status = $4
    WHERE api_id = $5
    RETURNING *
  `;
  return await queryOne<Match>(queryText, [homeScore, awayScore, minute, status, apiId]);
}

// Buscar partidas de um time
export async function getMatchesByTeam(teamId: number, limit: number = 20): Promise<Match[]> {
  const base = `
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE (m.home_team_id = $1 OR m.away_team_id = $1)
  `;
  const select = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
  `;
  // Ao vivo primeiro, depois os próximos (mais próximos no topo),
  // e por fim os resultados recentes — evita que uma temporada
  // inteira de fixtures "empurre" o próximo jogo para fora do limite.
  const [proximos, recentes] = await Promise.all([
    query<Match>(
      `${select} ${base} AND m.status IN ('NS', 'PENDING', 'LIVE', 'HT')
       ORDER BY m.scheduled_date ASC LIMIT $2`,
      [teamId, limit]
    ),
    query<Match>(
      `${select} ${base} AND m.status NOT IN ('NS', 'PENDING', 'LIVE', 'HT')
       ORDER BY m.scheduled_date DESC LIMIT $2`,
      [teamId, limit]
    ),
  ]);
  return [...proximos, ...recentes];
}

// Buscar partidas de uma liga
export async function getMatchesByLeague(
  leagueId: number,
  season?: number,
  limit: number = 50
): Promise<Match[]> {
  let queryText = `
    SELECT
      m.*,
      l.name as league_name,
      l.flag_url as league_flag,
      l.logo_url as league_logo,
      ht.name as home_team_name,
      ht.logo_url as home_team_logo,
      at.name as away_team_name,
      at.logo_url as away_team_logo
    FROM matches m
    JOIN leagues l ON m.league_id = l.id
    JOIN teams ht ON m.home_team_id = ht.id
    JOIN teams at ON m.away_team_id = at.id
    WHERE m.league_id = $1
  `;
  const params: any[] = [leagueId];

  if (season) {
    queryText += ` AND m.season_id = $2`;
    params.push(season);
  }

  queryText += ` ORDER BY m.scheduled_date DESC LIMIT $${params.length + 1}`;
  params.push(limit);

  return await query<Match>(queryText, params);
}
