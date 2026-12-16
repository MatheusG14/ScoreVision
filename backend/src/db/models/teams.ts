// ============================================
// ScoreVision - Modelo de Times
// ============================================

import { query, queryOne, execute } from '../connection';
import { Team } from '../../types';

// Buscar todos os times
export async function getAllTeams(): Promise<Team[]> {
  const queryText = 'SELECT * FROM teams ORDER BY name';
  return await query<Team>(queryText);
}

// Buscar time por ID
export async function getTeamById(id: number): Promise<Team | null> {
  const queryText = 'SELECT * FROM teams WHERE id = $1';
  return await queryOne<Team>(queryText, [id]);
}

// Buscar time por API ID
export async function getTeamByApiId(apiId: number): Promise<Team | null> {
  const queryText = 'SELECT * FROM teams WHERE api_id = $1';
  return await queryOne<Team>(queryText, [apiId]);
}

// Buscar times por nome (busca aproximada)
export async function searchTeamsByName(name: string, limit: number = 10): Promise<Team[]> {
  const queryText = `
    SELECT * FROM teams
    WHERE name ILIKE $1 OR name_pt ILIKE $1 OR short_name ILIKE $1
    ORDER BY
      CASE
        WHEN name ILIKE $1 THEN 1
        WHEN name_pt ILIKE $1 THEN 2
        WHEN short_name ILIKE $1 THEN 3
        ELSE 4
      END
    LIMIT $2
  `;
  return await query<Team>(queryText, [`%${name}%`, limit]);
}

// Buscar times por país
export async function getTeamsByCountry(country: string): Promise<Team[]> {
  const queryText = 'SELECT * FROM teams WHERE country = $1 ORDER BY name';
  return await query<Team>(queryText, [country]);
}

// Criar time
export async function createTeam(team: Partial<Team>): Promise<Team> {
  const queryText = `
    INSERT INTO teams (
      api_id, name, name_pt, short_name, code, logo_url, country,
      founded, venue_name, venue_city, venue_capacity, venue_surface,
      website, national_team
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;
  const result = await execute(queryText, [
    team.api_id,
    team.name,
    team.name_pt,
    team.short_name,
    team.code,
    team.logo_url,
    team.country,
    team.founded,
    team.venue_name,
    team.venue_city,
    team.venue_capacity,
    team.venue_surface,
    team.website,
    team.national_team,
  ]);
  return result.rows[0] as Team;
}

// Atualizar time
export async function updateTeam(id: number, updates: Partial<Team>): Promise<Team | null> {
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
    UPDATE teams
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as Team || null;
}
