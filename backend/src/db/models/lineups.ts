// ============================================
// ScoreVision - Modelo de Escalações
// ============================================

import { query, queryOne, execute } from '../connection';
import { Lineup, LineupPlayer } from '../../types';

// Buscar escalações de uma partida
export async function getMatchLineups(matchId: number): Promise<Lineup[]> {
  const queryText = `
    SELECT
      l.*,
      t.name as team_name,
      t.logo_url as team_logo,
      c.name as coach_name,
      c.photo_url as coach_photo
    FROM lineups l
    JOIN teams t ON l.team_id = t.id
    LEFT JOIN coaches c ON l.coach_id = c.id
    WHERE l.match_id = $1
  `;
  return await query<Lineup>(queryText, [matchId]);
}

// Buscar escalação de um time em uma partida
export async function getTeamLineup(matchId: number, teamId: number): Promise<Lineup | null> {
  const queryText = `
    SELECT
      l.*,
      t.name as team_name,
      t.logo_url as team_logo,
      c.name as coach_name,
      c.photo_url as coach_photo
    FROM lineups l
    JOIN teams t ON l.team_id = t.id
    LEFT JOIN coaches c ON l.coach_id = c.id
    WHERE l.match_id = $1 AND l.team_id = $2
  `;
  return await queryOne<Lineup>(queryText, [matchId, teamId]);
}

// Criar escalação
export async function createLineup(lineup: Partial<Lineup>): Promise<Lineup> {
  const queryText = `
    INSERT INTO lineups (match_id, team_id, formation, coach_id)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;
  const result = await execute(queryText, [
    lineup.match_id,
    lineup.team_id,
    lineup.formation,
    lineup.coach_id,
  ]);
  return result.rows[0] as Lineup;
}

// Buscar jogadores de uma escalação
export async function getLineupPlayers(lineupId: number): Promise<LineupPlayer[]> {
  const queryText = `
    SELECT
      lp.*,
      p.name as player_name,
      p.photo_url as player_photo,
      p.position as player_position
    FROM lineup_players lp
    JOIN players p ON lp.player_id = p.id
    WHERE lp.lineup_id = $1
    ORDER BY
      CASE WHEN lp.is_starting = TRUE THEN 0 ELSE 1 END,
      lp.position,
      lp.shirt_number
  `;
  return await query<LineupPlayer>(queryText, [lineupId]);
}

// Buscar jogadores titulares de uma escalação
export async function getStartingPlayers(lineupId: number): Promise<LineupPlayer[]> {
  const queryText = `
    SELECT
      lp.*,
      p.name as player_name,
      p.photo_url as player_photo,
      p.position as player_position
    FROM lineup_players lp
    JOIN players p ON lp.player_id = p.id
    WHERE lp.lineup_id = $1 AND lp.is_starting = TRUE
    ORDER BY lp.position, lp.shirt_number
  `;
  return await query<LineupPlayer>(queryText, [lineupId]);
}

// Buscar jogadores reservas de uma escalação
export async function getSubstitutePlayers(lineupId: number): Promise<LineupPlayer[]> {
  const queryText = `
    SELECT
      lp.*,
      p.name as player_name,
      p.photo_url as player_photo,
      p.position as player_position
    FROM lineup_players lp
    JOIN players p ON lp.player_id = p.id
    WHERE lp.lineup_id = $1 AND lp.is_starting = FALSE
    ORDER BY lp.position, lp.shirt_number
  `;
  return await query<LineupPlayer>(queryText, [lineupId]);
}

// Criar jogador na escalação
export async function createLineupPlayer(player: Partial<LineupPlayer>): Promise<LineupPlayer> {
  const queryText = `
    INSERT INTO lineup_players (
      lineup_id, player_id, position, shirt_number, is_starting,
      captain, rating, minutes_played, xg
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;
  const result = await execute(queryText, [
    player.lineup_id,
    player.player_id,
    player.position,
    player.shirt_number,
    player.is_starting,
    player.captain,
    player.rating,
    player.minutes_played || 0,
    player.xg || 0,
  ]);
  return result.rows[0] as LineupPlayer;
}

// Criar múltiplos jogadores na escalação
export async function createBulkLineupPlayers(players: Partial<LineupPlayer>[]): Promise<LineupPlayer[]> {
  if (players.length === 0) return [];

  const queryText = `
    INSERT INTO lineup_players (
      lineup_id, player_id, position, shirt_number, is_starting,
      captain, rating, minutes_played, xg
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;

  const createdPlayers: LineupPlayer[] = [];
  for (const player of players) {
    const result = await execute(queryText, [
      player.lineup_id,
      player.player_id,
      player.position,
      player.shirt_number,
      player.is_starting,
      player.captain,
      player.rating,
      player.minutes_played || 0,
      player.xg || 0,
    ]);
    createdPlayers.push(result.rows[0] as LineupPlayer);
  }

  return createdPlayers;
}

// Atualizar jogador na escalação
export async function updateLineupPlayer(id: number, updates: Partial<LineupPlayer>): Promise<LineupPlayer | null> {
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
    UPDATE lineup_players
    SET ${fields.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as LineupPlayer || null;
}

// Deletar jogadores de uma escalação
export async function deleteLineupPlayers(lineupId: number): Promise<void> {
  const queryText = 'DELETE FROM lineup_players WHERE lineup_id = $1';
  await execute(queryText, [lineupId]);
}

// Deletar escalação
export async function deleteLineup(matchId: number, teamId: number): Promise<void> {
  const queryText = 'DELETE FROM lineups WHERE match_id = $1 AND team_id = $2';
  await execute(queryText, [matchId, teamId]);
}
