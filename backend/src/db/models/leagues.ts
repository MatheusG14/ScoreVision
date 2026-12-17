// ============================================
// ScoreVision - Modelo de Campeonatos
// ============================================

import { query, queryOne, execute } from '../connection';
import { League, Season } from '../../types';

// Buscar todos os campeonatos
export async function getAllLeagues(): Promise<League[]> {
  const queryText = 'SELECT * FROM leagues ORDER BY country, name';
  return await query<League>(queryText);
}

// Buscar campeonato por ID
export async function getLeagueById(id: number): Promise<League | null> {
  const queryText = 'SELECT * FROM leagues WHERE id = $1';
  return await queryOne<League>(queryText, [id]);
}

// Buscar campeonato por API ID
export async function getLeagueByApiId(apiId: number): Promise<League | null> {
  const queryText = 'SELECT * FROM leagues WHERE api_id = $1';
  return await queryOne<League>(queryText, [apiId]);
}

// Buscar campeonatos por país
export async function getLeaguesByCountry(country: string): Promise<League[]> {
  const queryText = 'SELECT * FROM leagues WHERE country = $1 ORDER BY name';
  return await query<League>(queryText, [country]);
}

// Criar campeonato
export async function createLeague(league: Partial<League>): Promise<League> {
  const queryText = `
    INSERT INTO leagues (
      api_id, name, name_pt, country, country_code, flag_url,
      logo_url, type, season, current_season_id, coverage
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;
  const result = await execute(queryText, [
    league.api_id,
    league.name,
    league.name_pt,
    league.country,
    league.country_code,
    league.flag_url,
    league.logo_url,
    league.type,
    league.season,
    league.current_season_id,
    league.coverage,
  ]);
  return result.rows[0] as League;
}

// Atualizar campeonato
export async function updateLeague(id: number, updates: Partial<League>): Promise<League | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined) {
      fields.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  });

  if (fields.length === 0) return null;

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(id);

  const queryText = `
    UPDATE leagues
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as League || null;
}

// Buscar temporadas de um campeonato
export async function getSeasonsByLeague(leagueId: number): Promise<Season[]> {
  const queryText = 'SELECT * FROM seasons WHERE league_id = $1 ORDER BY year DESC';
  return await query<Season>(queryText, [leagueId]);
}

// Buscar temporada atual de um campeonato
export async function getCurrentSeason(leagueId: number): Promise<Season | null> {
  const queryText = 'SELECT * FROM seasons WHERE league_id = $1 AND current = TRUE';
  return await queryOne<Season>(queryText, [leagueId]);
}

// Buscar temporada mais recente de um campeonato
export async function getLatestSeason(leagueId: number): Promise<Season | null> {
  const queryText = 'SELECT * FROM seasons WHERE league_id = $1 ORDER BY year DESC LIMIT 1';
  return await queryOne<Season>(queryText, [leagueId]);
}

// Buscar ou criar temporada de um campeonato (por ano)
export async function getOrCreateSeason(leagueId: number, year: number): Promise<Season> {
  const existing = await queryOne<Season>(
    'SELECT * FROM seasons WHERE league_id = $1 AND year = $2',
    [leagueId, year]
  );
  if (existing) return existing;

  try {
    return await createSeason({ league_id: leagueId, year, current: true });
  } catch (err) {
    // Corrida: outro processo pode ter criado a temporada
    const again = await queryOne<Season>(
      'SELECT * FROM seasons WHERE league_id = $1 AND year = $2',
      [leagueId, year]
    );
    if (again) return again;
    throw err;
  }
}

// Criar temporada
export async function createSeason(season: Partial<Season>): Promise<Season> {
  const queryText = `
    INSERT INTO seasons (league_id, year, start_date, end_date, current, coverage)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  const result = await execute(queryText, [
    season.league_id,
    season.year,
    season.start_date,
    season.end_date,
    season.current,
    season.coverage,
  ]);
  return result.rows[0] as Season;
}
