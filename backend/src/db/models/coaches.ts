// ============================================
// ScoreVision - Modelo de Técnicos
// ============================================

import { queryOne, execute } from '../connection';
import { Coach } from '../../types';

// Buscar técnico por ID
export async function getCoachById(id: number): Promise<Coach | null> {
  const queryText = 'SELECT * FROM coaches WHERE id = $1';
  return await queryOne<Coach>(queryText, [id]);
}

// Buscar técnico por API ID
export async function getCoachByApiId(apiId: number): Promise<Coach | null> {
  const queryText = 'SELECT * FROM coaches WHERE api_id = $1';
  return await queryOne<Coach>(queryText, [apiId]);
}

// Criar técnico
export async function createCoach(coach: Partial<Coach>): Promise<Coach> {
  const queryText = `
    INSERT INTO coaches (api_id, team_id, name, photo_url, nationality, birth_date, age)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `;
  const result = await execute(queryText, [
    coach.api_id,
    coach.team_id,
    coach.name,
    coach.photo_url,
    coach.nationality,
    coach.birth_date,
    coach.age,
  ]);
  return result.rows[0] as Coach;
}

// Atualizar técnico
export async function updateCoach(id: number, updates: Partial<Coach>): Promise<Coach | null> {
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
    UPDATE coaches
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as Coach || null;
}
