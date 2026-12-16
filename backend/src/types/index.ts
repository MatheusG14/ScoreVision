// ============================================
// ScoreVision - Tipos TypeScript
// ============================================

export interface League {
  id: number;
  api_id: number;
  name: string;
  name_pt?: string;
  country?: string;
  country_code?: string;
  flag_url?: string;
  logo_url?: string;
  type?: string;
  season?: number;
  current_season_id?: number;
  coverage?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface Season {
  id: number;
  league_id: number;
  year: number;
  start_date?: Date;
  end_date?: Date;
  current: boolean;
  coverage?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface Team {
  id: number;
  api_id: number;
  name: string;
  name_pt?: string;
  short_name?: string;
  code?: string;
  logo_url?: string;
  country?: string;
  founded?: number;
  venue_name?: string;
  venue_city?: string;
  venue_capacity?: number;
  venue_surface?: string;
  website?: string;
  national_team?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Player {
  id: number;
  api_id: number;
  team_id?: number;
  first_name?: string;
  last_name?: string;
  name: string;
  photo_url?: string;
  nationality?: string;
  nationality_code?: string;
  birth_date?: Date;
  age?: number;
  height?: number;
  weight?: number;
  position?: string;
  shirt_number?: number;
  preferred_foot?: string;
  market_value?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Coach {
  id: number;
  api_id: number;
  team_id?: number;
  name: string;
  photo_url?: string;
  nationality?: string;
  birth_date?: Date;
  age?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Match {
  id: number;
  api_id: number;
  league_id: number;
  season_id?: number;
  home_team_id: number;
  away_team_id: number;
  home_score: number;
  away_score: number;
  home_half_time_score?: number;
  away_half_time_score?: number;
  status: string;
  minute?: number;
  elapsed_time?: number;
  scheduled_date: Date;
  start_date?: Date;
  finished_date?: Date;
  stadium?: string;
  referee?: string;
  attendance?: number;
  round?: string;
  home_formation?: string;
  away_formation?: string;
  home_goals: number;
  away_goals: number;
  xg_home: number;
  xg_away: number;
  win_probability_home: number;
  win_probability_draw: number;
  win_probability_away: number;
  created_at: Date;
  updated_at: Date;
}

export interface MatchEvent {
  id: number;
  match_id: number;
  api_id?: number;
  elapsed?: number;
  elapsed_plus?: number;
  team_id?: number;
  player_id?: number;
  assist_player_id?: number;
  type: string;
  detail?: string;
  comments?: string;
  is_home?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface MatchStatistics {
  id: number;
  match_id: number;
  team_id: number;
  possession: number;
  shots_total: number;
  shots_on_goal: number;
  shots_off_goal: number;
  blocked_shots: number;
  shots_inside_box: number;
  shots_outside_box: number;
  passes_total: number;
  passes_accuracy: number;
  fouls: number;
  corners: number;
  offsides: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  interceptions: number;
  hit_woodwork: number;
  tackles: number;
  dribbles_success: number;
  dribbles_attempts: number;
  duels_won: number;
  duels_total: number;
  aerials_won: number;
  aerials_total: number;
  created_at: Date;
  updated_at: Date;
}

export interface Lineup {
  id: number;
  match_id: number;
  team_id: number;
  formation?: string;
  coach_id?: number;
  created_at: Date;
  updated_at: Date;
}

export interface LineupPlayer {
  id: number;
  lineup_id: number;
  player_id: number;
  position?: string;
  shirt_number?: number;
  is_starting: boolean;
  captain: boolean;
  rating?: number;
  minutes_played: number;
  xg: number;
  created_at: Date;
  updated_at: Date;
}

export interface Shot {
  id: number;
  match_id: number;
  team_id: number;
  player_id?: number;
  minute?: number;
  is_home: boolean;
  x: number;
  y: number;
  xg: number;
  situation?: string;
  body_part?: string;
  outcome?: string;
  technique?: string;
  is_assisted: boolean;
  assist_player_id?: number;
  created_at: Date;
}

export interface Standing {
  id: number;
  league_id: number;
  season_id: number;
  team_id: number;
  position: number;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  form?: string;
  home_played: number;
  home_won: number;
  home_draw: number;
  home_lost: number;
  home_goals_for: number;
  home_goals_against: number;
  away_played: number;
  away_won: number;
  away_draw: number;
  away_lost: number;
  away_goals_for: number;
  away_goals_against: number;
  updated_at: Date;
}

export interface TopScorer {
  id: number;
  league_id: number;
  season_id: number;
  player_id: number;
  team_id: number;
  goals: number;
  assists: number;
  penalties: number;
  matches: number;
  minutes: number;
  updated_at: Date;
}

export interface MomentumWindow {
  id: number;
  match_id: number;
  start_minute: number;
  end_minute: number;
  momentum_home: number;
  momentum_away: number;
  shots_home: number;
  shots_away: number;
  corners_home: number;
  corners_away: number;
  possession_home: number;
  possession_away: number;
  dangerous_attacks_home: number;
  dangerous_attacks_away: number;
  created_at: Date;
}

export interface Insight {
  id: number;
  match_id: number;
  event_id?: number;
  type: string;
  title?: string;
  description?: string;
  impact_home?: number;
  impact_away?: number;
  xg?: number;
  minute?: number;
  created_at: Date;
}

export interface User {
  id: number;
  email: string;
  password_hash?: string;
  google_id?: string;
  name?: string;
  avatar_url?: string;
  locale: string;
  timezone: string;
  created_at: Date;
  updated_at: Date;
}

export interface Favorite {
  id: number;
  user_id: number;
  favorite_type: string;
  favorite_id: number;
  created_at: Date;
}

export interface UserSettings {
  id: number;
  user_id: number;
  sound_enabled: boolean;
  volume: number;
  event_sounds: Record<string, boolean>;
  favorites_only: boolean;
  theme: string;
  notifications_enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

// Tipos para WebSocket
export interface WebSocketMessage {
  type: 'match_event' | 'stats_update' | 'insight_update' | 'win_probability_update';
  data: any;
  timestamp: Date;
}

export interface MatchEventMessage extends WebSocketMessage {
  type: 'match_event';
  data: {
    match_id: number;
    event: MatchEvent;
  };
}

export interface StatsUpdateMessage extends WebSocketMessage {
  type: 'stats_update';
  data: {
    match_id: number;
    home_stats: MatchStatistics;
    away_stats: MatchStatistics;
  };
}

export interface InsightUpdateMessage extends WebSocketMessage {
  type: 'insight_update';
  data: {
    match_id: number;
    insight: Insight;
  };
}

export interface WinProbabilityUpdateMessage extends WebSocketMessage {
  type: 'win_probability_update';
  data: {
    match_id: number;
    win_probability_home: number;
    win_probability_draw: number;
    win_probability_away: number;
  };
}

// Tipos para API de futebol externa
export interface FootballAPIFixture {
  fixture: {
    id: number;
    referee: string;
    timezone: string;
    date: string;
    timestamp: number;
    status: {
      long: string;
      short: string;
      elapsed: number;
    };
    league: {
      id: number;
      name: string;
      country: string;
      logo: string;
      flag: string;
      season: number;
      round: string;
    };
    teams: {
      home: {
        id: number;
        name: string;
        logo: string;
        winner: boolean | null;
      };
      away: {
        id: number;
        name: string;
        logo: string;
        winner: boolean | null;
      };
    };
    goals: {
      home: number;
      away: number;
    };
    score: {
      halftime: {
        home: number;
        away: number;
      };
      fulltime: {
        home: number;
        away: number;
      };
      extratime: {
        home: number | null;
        away: number | null;
      };
      penalty: {
        home: number | null;
        away: number | null;
      };
    };
    events: any[];
    statistics: any[];
    lineups: any[];
    players: any[];
  };
}

// Tipos para filtros de busca
export interface MatchFilters {
  date?: string;
  league?: number;
  live?: boolean;
  finished?: boolean;
  team?: number;
}

export interface SearchFilters {
  q: string;
  type?: 'team' | 'player' | 'league';
  limit?: number;
}
