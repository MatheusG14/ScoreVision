// ============================================
// ScoreVision - Modelo de Insights (Análises)
// ============================================

import { query, execute } from '../connection';
import { Insight, MomentumWindow, Shot } from '../../types';

// Buscar insights de uma partida
export async function getMatchInsights(matchId: number): Promise<Insight[]> {
  const queryText = `
    SELECT * FROM insights
    WHERE match_id = $1
    ORDER BY created_at DESC
  `;
  return await query<Insight>(queryText, [matchId]);
}

// Criar insight
export async function createInsight(insight: Partial<Insight>): Promise<Insight> {
  const queryText = `
    INSERT INTO insights (
      match_id, event_id, type, title, description,
      impact_home, impact_away, xg, minute
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;
  const result = await execute(queryText, [
    insight.match_id,
    insight.event_id,
    insight.type,
    insight.title,
    insight.description,
    insight.impact_home,
    insight.impact_away,
    insight.xg,
    insight.minute,
  ]);
  return result.rows[0] as Insight;
}

// Buscar janelas de momentum de uma partida
export async function getMomentumWindows(matchId: number): Promise<MomentumWindow[]> {
  const queryText = `
    SELECT * FROM momentum_windows
    WHERE match_id = $1
    ORDER BY start_minute ASC
  `;
  return await query<MomentumWindow>(queryText, [matchId]);
}

// Criar janela de momentum
export async function createMomentumWindow(window: Partial<MomentumWindow>): Promise<MomentumWindow> {
  const queryText = `
    INSERT INTO momentum_windows (
      match_id, start_minute, end_minute, momentum_home, momentum_away,
      shots_home, shots_away, corners_home, corners_away,
      possession_home, possession_away, dangerous_attacks_home, dangerous_attacks_away
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *
  `;
  const result = await execute(queryText, [
    window.match_id,
    window.start_minute,
    window.end_minute,
    window.momentum_home || 0,
    window.momentum_away || 0,
    window.shots_home || 0,
    window.shots_away || 0,
    window.corners_home || 0,
    window.corners_away || 0,
    window.possession_home || 0,
    window.possession_away || 0,
    window.dangerous_attacks_home || 0,
    window.dangerous_attacks_away || 0,
  ]);
  return result.rows[0] as MomentumWindow;
}

// Deletar janelas de momentum de uma partida
export async function deleteMomentumWindows(matchId: number): Promise<void> {
  const queryText = 'DELETE FROM momentum_windows WHERE match_id = $1';
  await execute(queryText, [matchId]);
}

// Buscar chutes de uma partida (shot map)
export async function getShots(matchId: number): Promise<Shot[]> {
  const queryText = `
    SELECT
      s.*,
      p.name as player_name,
      p.photo_url as player_photo,
      t.name as team_name,
      t.logo_url as team_logo
    FROM shots s
    LEFT JOIN players p ON s.player_id = p.id
    LEFT JOIN teams t ON s.team_id = t.id
    WHERE s.match_id = $1
    ORDER BY s.minute ASC
  `;
  return await query<Shot>(queryText, [matchId]);
}

// Criar chute
export async function createShot(shot: Partial<Shot>): Promise<Shot> {
  const queryText = `
    INSERT INTO shots (
      match_id, team_id, player_id, minute, is_home, x, y, xg,
      situation, body_part, outcome, technique, is_assisted, assist_player_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;
  const result = await execute(queryText, [
    shot.match_id,
    shot.team_id,
    shot.player_id,
    shot.minute,
    shot.is_home,
    shot.x,
    shot.y,
    shot.xg || 0,
    shot.situation,
    shot.body_part,
    shot.outcome,
    shot.technique,
    shot.is_assisted || false,
    shot.assist_player_id,
  ]);
  return result.rows[0] as Shot;
}

// Criar múltiplos chutes
export async function createBulkShots(shots: Partial<Shot>[]): Promise<Shot[]> {
  if (shots.length === 0) return [];

  const queryText = `
    INSERT INTO shots (
      match_id, team_id, player_id, minute, is_home, x, y, xg,
      situation, body_part, outcome, technique, is_assisted, assist_player_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;

  const createdShots: Shot[] = [];
  for (const shot of shots) {
    const result = await execute(queryText, [
      shot.match_id,
      shot.team_id,
      shot.player_id,
      shot.minute,
      shot.is_home,
      shot.x,
      shot.y,
      shot.xg || 0,
      shot.situation,
      shot.body_part,
      shot.outcome,
      shot.technique,
      shot.is_assisted || false,
      shot.assist_player_id,
    ]);
    createdShots.push(result.rows[0] as Shot);
  }

  return createdShots;
}

// Deletar chutes de uma partida
export async function deleteShots(matchId: number): Promise<void> {
  const queryText = 'DELETE FROM shots WHERE match_id = $1';
  await execute(queryText, [matchId]);
}
