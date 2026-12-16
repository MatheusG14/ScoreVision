// ============================================
// ScoreVision - Modelo de Jogadores
// ============================================

import { query, queryOne, execute } from '../connection';
import { Player } from '../../types';

// Buscar jogador por ID
export async function getPlayerById(id: number): Promise<Player | null> {
  const queryText = `
    SELECT p.*, t.name as team_name, t.logo_url as team_logo
    FROM players p
    LEFT JOIN teams t ON p.team_id = t.id
    WHERE p.id = $1
  `;
  return await queryOne<Player>(queryText, [id]);
}

// Buscar jogador por API ID
export async function getPlayerByApiId(apiId: number): Promise<Player | null> {
  const queryText = 'SELECT * FROM players WHERE api_id = $1';
  return await queryOne<Player>(queryText, [apiId]);
}

// Buscar jogadores por nome (busca aproximada)
export async function searchPlayersByName(name: string, limit: number = 10): Promise<Player[]> {
  const queryText = `
    SELECT p.*, t.name as team_name, t.logo_url as team_logo
    FROM players p
    LEFT JOIN teams t ON p.team_id = t.id
    WHERE p.name ILIKE $1
    ORDER BY p.name
    LIMIT $2
  `;
  return await query<Player>(queryText, [`%${name}%`, limit]);
}

// Buscar jogadores de um time
export async function getPlayersByTeam(teamId: number): Promise<Player[]> {
  const queryText = 'SELECT * FROM players WHERE team_id = $1 ORDER BY position, name';
  return await query<Player>(queryText, [teamId]);
}

// Criar jogador
export async function createPlayer(player: Partial<Player>): Promise<Player> {
  const queryText = `
    INSERT INTO players (
      api_id, team_id, first_name, last_name, name, photo_url,
      nationality, nationality_code, birth_date, age, height, weight,
      position, shirt_number, preferred_foot, market_value
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
    RETURNING *
  `;
  const result = await execute(queryText, [
    player.api_id,
    player.team_id,
    player.first_name,
    player.last_name,
    player.name,
    player.photo_url,
    player.nationality,
    player.nationality_code,
    player.birth_date,
    player.age,
    player.height,
    player.weight,
    player.position,
    player.shirt_number,
    player.preferred_foot,
    player.market_value,
  ]);
  return result.rows[0] as Player;
}

// Atualizar jogador
export async function updatePlayer(id: number, updates: Partial<Player>): Promise<Player | null> {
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
    UPDATE players
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as Player || null;
}
