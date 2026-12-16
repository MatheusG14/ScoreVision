// ============================================
// ScoreVision - Modelo de Estatísticas e Classificação
// ============================================

import { query, queryOne, execute } from '../connection';
import { MatchStatistics, Standing, TopScorer } from '../../types';

// Buscar estatísticas de uma partida
export async function getMatchStatistics(matchId: number): Promise<MatchStatistics[]> {
  const queryText = `
    SELECT ms.*, t.name as team_name, t.logo_url as team_logo
    FROM match_statistics ms
    JOIN teams t ON ms.team_id = t.id
    WHERE ms.match_id = $1
  `;
  return await query<MatchStatistics>(queryText, [matchId]);
}

// Buscar estatísticas de um time em uma partida
export async function getTeamMatchStatistics(matchId: number, teamId: number): Promise<MatchStatistics | null> {
  const queryText = 'SELECT * FROM match_statistics WHERE match_id = $1 AND team_id = $2';
  return await queryOne<MatchStatistics>(queryText, [matchId, teamId]);
}

// Criar estatísticas de partida
export async function createMatchStatistics(stats: Partial<MatchStatistics>): Promise<MatchStatistics> {
  const queryText = `
    INSERT INTO match_statistics (
      match_id, team_id, possession, shots_total, shots_on_goal,
      shots_off_goal, blocked_shots, shots_inside_box, shots_outside_box,
      passes_total, passes_accuracy, fouls, corners, offsides,
      yellow_cards, red_cards, saves, interceptions, hit_woodwork,
      tackles, dribbles_success, dribbles_attempts, duels_won, duels_total,
      aerials_won, aerials_total
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)
    RETURNING *
  `;
  const result = await execute(queryText, [
    stats.match_id,
    stats.team_id,
    stats.possession || 0,
    stats.shots_total || 0,
    stats.shots_on_goal || 0,
    stats.shots_off_goal || 0,
    stats.blocked_shots || 0,
    stats.shots_inside_box || 0,
    stats.shots_outside_box || 0,
    stats.passes_total || 0,
    stats.passes_accuracy || 0,
    stats.fouls || 0,
    stats.corners || 0,
    stats.offsides || 0,
    stats.yellow_cards || 0,
    stats.red_cards || 0,
    stats.saves || 0,
    stats.interceptions || 0,
    stats.hit_woodwork || 0,
    stats.tackles || 0,
    stats.dribbles_success || 0,
    stats.dribbles_attempts || 0,
    stats.duels_won || 0,
    stats.duels_total || 0,
    stats.aerials_won || 0,
    stats.aerials_total || 0,
  ]);
  return result.rows[0] as MatchStatistics;
}

// Atualizar estatísticas de partida
export async function updateMatchStatistics(
  matchId: number,
  teamId: number,
  updates: Partial<MatchStatistics>
): Promise<MatchStatistics | null> {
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
  values.push(matchId);
  values.push(teamId);

  const queryText = `
    UPDATE match_statistics
    SET ${fields.join(', ')}
    WHERE match_id = $${paramIndex} AND team_id = $${paramIndex + 1}
    RETURNING *
  `;

  const result = await execute(queryText, values);
  return result.rows[0] as MatchStatistics || null;
}

// Buscar classificação de uma liga
export async function getStandings(leagueId: number, seasonId: number): Promise<Standing[]> {
  const queryText = `
    SELECT
      s.*,
      t.name as team_name,
      t.logo_url as team_logo,
      t.code as team_code
    FROM standings s
    JOIN teams t ON s.team_id = t.id
    WHERE s.league_id = $1 AND s.season_id = $2
    ORDER BY s.position ASC
  `;
  return await query<Standing>(queryText, [leagueId, seasonId]);
}

// Buscar classificação de um time
export async function getTeamStandings(teamId: number, leagueId: number, seasonId: number): Promise<Standing | null> {
  const queryText = `
    SELECT s.*, t.name as team_name, t.logo_url as team_logo
    FROM standings s
    JOIN teams t ON s.team_id = t.id
    WHERE s.team_id = $1 AND s.league_id = $2 AND s.season_id = $3
  `;
  return await queryOne<Standing>(queryText, [teamId, leagueId, seasonId]);
}

// Criar ou atualizar classificação
export async function upsertStanding(standing: Partial<Standing>): Promise<Standing> {
  const queryText = `
    INSERT INTO standings (
      league_id, season_id, team_id, position, played, won, draw, lost,
      goals_for, goals_against, points, form,
      home_played, home_won, home_draw, home_lost, home_goals_for, home_goals_against,
      away_played, away_won, away_draw, away_lost, away_goals_for, away_goals_against
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
    ON CONFLICT (league_id, season_id, team_id)
    DO UPDATE SET
      position = EXCLUDED.position,
      played = EXCLUDED.played,
      won = EXCLUDED.won,
      draw = EXCLUDED.draw,
      lost = EXCLUDED.lost,
      goals_for = EXCLUDED.goals_for,
      goals_against = EXCLUDED.goals_against,
      points = EXCLUDED.points,
      form = EXCLUDED.form,
      home_played = EXCLUDED.home_played,
      home_won = EXCLUDED.home_won,
      home_draw = EXCLUDED.home_draw,
      home_lost = EXCLUDED.home_lost,
      home_goals_for = EXCLUDED.home_goals_for,
      home_goals_against = EXCLUDED.home_goals_against,
      away_played = EXCLUDED.away_played,
      away_won = EXCLUDED.away_won,
      away_draw = EXCLUDED.away_draw,
      away_lost = EXCLUDED.away_lost,
      away_goals_for = EXCLUDED.away_goals_for,
      away_goals_against = EXCLUDED.away_goals_against,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
  const result = await execute(queryText, [
    standing.league_id,
    standing.season_id,
    standing.team_id,
    standing.position,
    standing.played || 0,
    standing.won || 0,
    standing.draw || 0,
    standing.lost || 0,
    standing.goals_for || 0,
    standing.goals_against || 0,
    standing.points || 0,
    standing.form,
    standing.home_played || 0,
    standing.home_won || 0,
    standing.home_draw || 0,
    standing.home_lost || 0,
    standing.home_goals_for || 0,
    standing.home_goals_against || 0,
    standing.away_played || 0,
    standing.away_won || 0,
    standing.away_draw || 0,
    standing.away_lost || 0,
    standing.away_goals_for || 0,
    standing.away_goals_against || 0,
  ]);
  return result.rows[0] as Standing;
}

// Buscar artilheiros de uma liga
export async function getTopScorers(leagueId: number, seasonId: number, limit: number = 20): Promise<TopScorer[]> {
  const queryText = `
    SELECT
      ts.*,
      p.name as player_name,
      p.photo_url as player_photo,
      p.position as player_position,
      t.name as team_name,
      t.logo_url as team_logo
    FROM top_scorers ts
    JOIN players p ON ts.player_id = p.id
    JOIN teams t ON ts.team_id = t.id
    WHERE ts.league_id = $1 AND ts.season_id = $2
    ORDER BY ts.goals DESC, ts.assists DESC
    LIMIT $3
  `;
  return await query<TopScorer>(queryText, [leagueId, seasonId, limit]);
}

// Criar ou atualizar artilheiro
export async function upsertTopScorer(scorer: Partial<TopScorer>): Promise<TopScorer> {
  const queryText = `
    INSERT INTO top_scorers (
      league_id, season_id, player_id, team_id, goals, assists,
      penalties, matches, minutes
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (league_id, season_id, player_id)
    DO UPDATE SET
      goals = EXCLUDED.goals,
      assists = EXCLUDED.assists,
      penalties = EXCLUDED.penalties,
      matches = EXCLUDED.matches,
      minutes = EXCLUDED.minutes,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
  const result = await execute(queryText, [
    scorer.league_id,
    scorer.season_id,
    scorer.player_id,
    scorer.team_id,
    scorer.goals || 0,
    scorer.assists || 0,
    scorer.penalties || 0,
    scorer.matches || 0,
    scorer.minutes || 0,
  ]);
  return result.rows[0] as TopScorer;
}
