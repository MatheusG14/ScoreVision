// ============================================
// ScoreVision - Modelo de Eventos de Partida
// ============================================

import { query, queryOne, execute } from '../connection';
import { MatchEvent } from '../../types';

// Buscar eventos de uma partida
export async function getMatchEvents(matchId: number): Promise<MatchEvent[]> {
  const queryText = `
    SELECT
      me.*,
      t.name as team_name,
      t.logo_url as team_logo,
      p.name as player_name,
      p.photo_url as player_photo,
      ap.name as assist_player_name
    FROM match_events me
    LEFT JOIN teams t ON me.team_id = t.id
    LEFT JOIN players p ON me.player_id = p.id
    LEFT JOIN players ap ON me.assist_player_id = ap.id
    WHERE me.match_id = $1
    ORDER BY me.elapsed ASC, me.id ASC
  `;
  return await query<MatchEvent>(queryText, [matchId]);
}

// Buscar evento por API ID
export async function getEventByApiId(apiId: number): Promise<MatchEvent | null> {
  const queryText = 'SELECT * FROM match_events WHERE api_id = $1';
  return await queryOne<MatchEvent>(queryText, [apiId]);
}

// Criar evento
export async function createEvent(event: Partial<MatchEvent>): Promise<MatchEvent> {
  const queryText = `
    INSERT INTO match_events (
      match_id, api_id, elapsed, elapsed_plus, team_id, player_id,
      assist_player_id, type, detail, comments, is_home
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;
  const result = await execute(queryText, [
    event.match_id,
    event.api_id,
    event.elapsed,
    event.elapsed_plus,
    event.team_id,
    event.player_id,
    event.assist_player_id,
    event.type,
    event.detail,
    event.comments,
    event.is_home,
  ]);
  return result.rows[0] as MatchEvent;
}

// Criar múltiplos eventos
export async function createBulkEvents(events: Partial<MatchEvent>[]): Promise<MatchEvent[]> {
  if (events.length === 0) return [];

  const queryText = `
    INSERT INTO match_events (
      match_id, api_id, elapsed, elapsed_plus, team_id, player_id,
      assist_player_id, type, detail, comments, is_home
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *
  `;

  const createdEvents: MatchEvent[] = [];
  for (const event of events) {
    const result = await execute(queryText, [
      event.match_id,
      event.api_id,
      event.elapsed,
      event.elapsed_plus,
      event.team_id,
      event.player_id,
      event.assist_player_id,
      event.type,
      event.detail,
      event.comments,
      event.is_home,
    ]);
    createdEvents.push(result.rows[0] as MatchEvent);
  }

  return createdEvents;
}

// Deletar eventos de uma partida
export async function deleteMatchEvents(matchId: number): Promise<void> {
  const queryText = 'DELETE FROM match_events WHERE match_id = $1';
  await execute(queryText, [matchId]);
}
