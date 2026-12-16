-- ============================================
-- ScoreVision - Schema SQL Completo
-- ============================================
-- Banco de dados: PostgreSQL
-- Charset: UTF8
-- Fuso horário: America/Sao_Paulo
-- ============================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================
-- TABELAS PRINCIPAIS
-- ============================================

-- Campeonatos
CREATE TABLE leagues (
    id SERIAL PRIMARY KEY,
    api_id INTEGER UNIQUE NOT NULL, -- ID da API externa
    name VARCHAR(255) NOT NULL,
    name_pt VARCHAR(255), -- Nome em português
    country VARCHAR(100),
    country_code VARCHAR(3),
    flag_url TEXT,
    logo_url TEXT,
    type VARCHAR(50), -- League, Cup, International
    season INTEGER,
    current_season_id INTEGER,
    coverage JSONB, -- Informações de cobertura da API
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_leagues_api_id ON leagues(api_id);
CREATE INDEX idx_leagues_country ON leagues(country);
CREATE INDEX idx_leagues_type ON leagues(type);

-- Temporadas
CREATE TABLE seasons (
    id SERIAL PRIMARY KEY,
    league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    start_date DATE,
    end_date DATE,
    current BOOLEAN DEFAULT FALSE,
    coverage JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(league_id, year)
);

CREATE INDEX idx_seasons_league_id ON seasons(league_id);
CREATE INDEX idx_seasons_year ON seasons(year);

-- Times
CREATE TABLE teams (
    id SERIAL PRIMARY KEY,
    api_id INTEGER UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    name_pt VARCHAR(255),
    short_name VARCHAR(100),
    code VARCHAR(10),
    logo_url TEXT,
    country VARCHAR(100),
    founded INTEGER,
    venue_name VARCHAR(255),
    venue_city VARCHAR(100),
    venue_capacity INTEGER,
    venue_surface VARCHAR(50),
    website TEXT,
    national_team BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_teams_api_id ON teams(api_id);
CREATE INDEX idx_teams_name ON teams(name);
CREATE INDEX idx_teams_country ON teams(country);
CREATE INDEX idx_teams_name_trgm ON teams USING gin(name gin_trgm_ops);

-- Jogadores
CREATE TABLE players (
    id SERIAL PRIMARY KEY,
    api_id INTEGER UNIQUE NOT NULL,
    team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    name VARCHAR(255) NOT NULL,
    photo_url TEXT,
    nationality VARCHAR(100),
    nationality_code VARCHAR(3),
    birth_date DATE,
    age INTEGER,
    height INTEGER, -- em cm
    weight INTEGER, -- em kg
    position VARCHAR(50), -- GK, DF, MF, FW
    shirt_number INTEGER,
    preferred_foot VARCHAR(10), -- Left, Right
    market_value INTEGER, -- em euros
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_players_api_id ON players(api_id);
CREATE INDEX idx_players_team_id ON players(team_id);
CREATE INDEX idx_players_name ON players(name);
CREATE INDEX idx_players_name_trgm ON players USING gin(name gin_trgm_ops);
CREATE INDEX idx_players_position ON players(position);

-- Técnicos
CREATE TABLE coaches (
    id SERIAL PRIMARY KEY,
    api_id INTEGER UNIQUE NOT NULL,
    team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    photo_url TEXT,
    nationality VARCHAR(100),
    birth_date DATE,
    age INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_coaches_api_id ON coaches(api_id);
CREATE INDEX idx_coaches_team_id ON coaches(team_id);

-- Partidas
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    api_id INTEGER UNIQUE NOT NULL,
    league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    season_id INTEGER REFERENCES seasons(id) ON DELETE SET NULL,
    home_team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    away_team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    home_score INTEGER DEFAULT 0,
    away_score INTEGER DEFAULT 0,
    home_half_time_score INTEGER,
    away_half_time_score INTEGER,
    status VARCHAR(50) NOT NULL, -- NS, PENDING, LIVE, HT, FT, AWD, CANCELLED
    minute INTEGER, -- Minuto atual se ao vivo
    elapsed_time INTEGER, -- Tempo decorrido
    scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE,
    finished_date TIMESTAMP WITH TIME ZONE,
    stadium VARCHAR(255),
    referee VARCHAR(255),
    attendance INTEGER,
    round VARCHAR(100),
    home_formation VARCHAR(10), -- 4-3-3, etc
    away_formation VARCHAR(10),
    home_goals INTEGER DEFAULT 0,
    away_goals INTEGER DEFAULT 0,
    xg_home DECIMAL(5,3) DEFAULT 0.000, -- xG acumulado
    xg_away DECIMAL(5,3) DEFAULT 0.000,
    win_probability_home DECIMAL(5,2) DEFAULT 0.00,
    win_probability_draw DECIMAL(5,2) DEFAULT 0.00,
    win_probability_away DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_matches_api_id ON matches(api_id);
CREATE INDEX idx_matches_league_id ON matches(league_id);
CREATE INDEX idx_matches_season_id ON matches(season_id);
CREATE INDEX idx_matches_home_team_id ON matches(home_team_id);
CREATE INDEX idx_matches_away_team_id ON matches(away_team_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_scheduled_date ON matches(scheduled_date);
CREATE INDEX idx_matches_date_team ON matches(scheduled_date, home_team_id, away_team_id);

-- Eventos da partida (gols, cartões, substituições, etc)
CREATE TABLE match_events (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    api_id INTEGER,
    elapsed INTEGER, -- Minuto do evento
    elapsed_plus INTEGER, -- Tempo adicional
    team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    assist_player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL, -- Goal, Card, Substitution, VAR, etc
    detail VARCHAR(100), -- Yellow Card, Red Card, Penalty Goal, etc
    comments TEXT,
    is_home BOOLEAN, -- Se o evento foi do time da casa
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_match_events_match_id ON match_events(match_id);
CREATE INDEX idx_match_events_type ON match_events(type);
CREATE INDEX idx_match_events_elapsed ON match_events(elapsed);

-- Estatísticas da partida
CREATE TABLE match_statistics (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    possession INTEGER DEFAULT 0, -- Porcentagem de posse
    shots_total INTEGER DEFAULT 0,
    shots_on_goal INTEGER DEFAULT 0,
    shots_off_goal INTEGER DEFAULT 0,
    blocked_shots INTEGER DEFAULT 0,
    shots_inside_box INTEGER DEFAULT 0,
    shots_outside_box INTEGER DEFAULT 0,
    passes_total INTEGER DEFAULT 0,
    passes_accuracy INTEGER DEFAULT 0, -- Porcentagem
    fouls INTEGER DEFAULT 0,
    corners INTEGER DEFAULT 0,
    offsides INTEGER DEFAULT 0,
    yellow_cards INTEGER DEFAULT 0,
    red_cards INTEGER DEFAULT 0,
    saves INTEGER DEFAULT 0,
    interceptions INTEGER DEFAULT 0,
    hit_woodwork INTEGER DEFAULT 0,
    tackles INTEGER DEFAULT 0,
    dribbles_success INTEGER DEFAULT 0,
    dribbles_attempts INTEGER DEFAULT 0,
    duels_won INTEGER DEFAULT 0,
    duels_total INTEGER DEFAULT 0,
    aerials_won INTEGER DEFAULT 0,
    aerials_total INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(match_id, team_id)
);

CREATE INDEX idx_match_statistics_match_id ON match_statistics(match_id);
CREATE INDEX idx_match_statistics_team_id ON match_statistics(team_id);

-- Escalações
CREATE TABLE lineups (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    formation VARCHAR(10),
    coach_id INTEGER REFERENCES coaches(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(match_id, team_id)
);

CREATE INDEX idx_lineups_match_id ON lineups(match_id);
CREATE INDEX idx_lineups_team_id ON lineups(team_id);

-- Jogadores na escalação
CREATE TABLE lineup_players (
    id SERIAL PRIMARY KEY,
    lineup_id INTEGER NOT NULL REFERENCES lineups(id) ON DELETE CASCADE,
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    position VARCHAR(10), -- GK, DF, MF, FW, SUB
    shirt_number INTEGER,
    is_starting BOOLEAN DEFAULT TRUE,
    captain BOOLEAN DEFAULT FALSE,
    rating DECIMAL(3,2), -- Nota do jogador (0-10)
    minutes_played INTEGER DEFAULT 0,
    xg DECIMAL(5,3) DEFAULT 0.000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lineup_players_lineup_id ON lineup_players(lineup_id);
CREATE INDEX idx_lineup_players_player_id ON lineup_players(player_id);

-- Chutes (shot map)
CREATE TABLE shots (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    minute INTEGER,
    is_home BOOLEAN,
    x DECIMAL(5,2), -- Coordenada X no campo (0-100)
    y DECIMAL(5,2), -- Coordenada Y no campo (0-100)
    xg DECIMAL(5,3) DEFAULT 0.000, -- xG do chute
    situation VARCHAR(50), -- Open play, Counter attack, Set piece, etc
    body_part VARCHAR(50), -- Right foot, Left foot, Head, etc
    outcome VARCHAR(50), -- Goal, Saved, Blocked, Missed, Woodwork
    technique VARCHAR(50), -- Normal, Volley, Half volley, etc
    is_assisted BOOLEAN DEFAULT FALSE,
    assist_player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_shots_match_id ON shots(match_id);
CREATE INDEX idx_shots_team_id ON shots(team_id);
CREATE INDEX idx_shots_player_id ON shots(player_id);

-- Classificação
CREATE TABLE standings (
    id SERIAL PRIMARY KEY,
    league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    played INTEGER DEFAULT 0,
    won INTEGER DEFAULT 0,
    draw INTEGER DEFAULT 0,
    lost INTEGER DEFAULT 0,
    goals_for INTEGER DEFAULT 0,
    goals_against INTEGER DEFAULT 0,
    goal_difference INTEGER DEFAULT 0,
    points INTEGER DEFAULT 0,
    form VARCHAR(10), -- Últimos 5 jogos: WWDLD
    home_played INTEGER DEFAULT 0,
    home_won INTEGER DEFAULT 0,
    home_draw INTEGER DEFAULT 0,
    home_lost INTEGER DEFAULT 0,
    home_goals_for INTEGER DEFAULT 0,
    home_goals_against INTEGER DEFAULT 0,
    away_played INTEGER DEFAULT 0,
    away_won INTEGER DEFAULT 0,
    away_draw INTEGER DEFAULT 0,
    away_lost INTEGER DEFAULT 0,
    away_goals_for INTEGER DEFAULT 0,
    away_goals_against INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(league_id, season_id, team_id)
);

CREATE INDEX idx_standings_league_id ON standings(league_id);
CREATE INDEX idx_standings_season_id ON standings(season_id);
CREATE INDEX idx_standings_team_id ON standings(team_id);
CREATE INDEX idx_standings_position ON standings(league_id, season_id, position);

-- Artilheiros
CREATE TABLE top_scorers (
    id SERIAL PRIMARY KEY,
    league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    goals INTEGER DEFAULT 0,
    assists INTEGER DEFAULT 0,
    penalties INTEGER DEFAULT 0,
    matches INTEGER DEFAULT 0,
    minutes INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(league_id, season_id, player_id)
);

CREATE INDEX idx_top_scorers_league_id ON top_scorers(league_id);
CREATE INDEX idx_top_scorers_season_id ON top_scorers(season_id);
CREATE INDEX idx_top_scorers_player_id ON top_scorers(player_id);

-- Janelas de momentum (para análise de pressão)
CREATE TABLE momentum_windows (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    start_minute INTEGER NOT NULL,
    end_minute INTEGER NOT NULL,
    momentum_home DECIMAL(5,2) DEFAULT 0.00,
    momentum_away DECIMAL(5,2) DEFAULT 0.00,
    shots_home INTEGER DEFAULT 0,
    shots_away INTEGER DEFAULT 0,
    corners_home INTEGER DEFAULT 0,
    corners_away INTEGER DEFAULT 0,
    possession_home INTEGER DEFAULT 0,
    possession_away INTEGER DEFAULT 0,
    dangerous_attacks_home INTEGER DEFAULT 0,
    dangerous_attacks_away INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_momentum_windows_match_id ON momentum_windows(match_id);
CREATE INDEX idx_momentum_windows_start_minute ON momentum_windows(start_minute);

-- Insights (análises inteligentes)
CREATE TABLE insights (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    event_id INTEGER REFERENCES match_events(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL, -- momentum_shift, chance_created, risk_alert, etc
    title VARCHAR(255),
    description TEXT,
    impact_home DECIMAL(5,2), -- Impacto na probabilidade do time da casa
    impact_away DECIMAL(5,2), -- Impacto na probabilidade do time visitante
    xg DECIMAL(5,3),
    minute INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_insights_match_id ON insights(match_id);
CREATE INDEX idx_insights_event_id ON insights(event_id);
CREATE INDEX idx_insights_type ON insights(type);
CREATE INDEX idx_insights_created_at ON insights(created_at);

-- ============================================
-- TABELAS DE USUÁRIO (FASE 2)
-- ============================================

-- Usuários
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    google_id VARCHAR(255) UNIQUE,
    name VARCHAR(255),
    avatar_url TEXT,
    locale VARCHAR(10) DEFAULT 'pt-BR',
    timezone VARCHAR(50) DEFAULT 'America/Sao_Paulo',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_google_id ON users(google_id);

-- Favoritos
CREATE TABLE favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    favorite_type VARCHAR(50) NOT NULL, -- team, player, league
    favorite_id INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, favorite_type, favorite_id)
);

CREATE INDEX idx_favorites_user_id ON favorites(user_id);
CREATE INDEX idx_favorites_type_id ON favorites(favorite_type, favorite_id);

-- Configurações do usuário
CREATE TABLE user_settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sound_enabled BOOLEAN DEFAULT TRUE,
    volume INTEGER DEFAULT 70, -- 0-100
    event_sounds JSONB DEFAULT '{"goal": true, "yellow_card": true, "red_card": true, "penalty": true, "whistle": true, "substitution": true, "dangerous_chance": true}',
    favorites_only BOOLEAN DEFAULT FALSE, -- Sons apenas para times favoritos
    theme VARCHAR(10) DEFAULT 'dark', -- light, dark
    notifications_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);

-- ============================================
-- TRIGGERS
-- ============================================

-- Atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a todas as tabelas com updated_at
CREATE TRIGGER update_leagues_updated_at BEFORE UPDATE ON leagues
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_seasons_updated_at BEFORE UPDATE ON seasons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_players_updated_at BEFORE UPDATE ON players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coaches_updated_at BEFORE UPDATE ON coaches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_match_events_updated_at BEFORE UPDATE ON match_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_match_statistics_updated_at BEFORE UPDATE ON match_statistics
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lineups_updated_at BEFORE UPDATE ON lineups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lineup_players_updated_at BEFORE UPDATE ON lineup_players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_standings_updated_at BEFORE UPDATE ON standings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_top_scorers_updated_at BEFORE UPDATE ON top_scorers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNÇÕES ÚTEIS
-- ============================================

-- Função para calcular saldo de gols
CREATE OR REPLACE FUNCTION calculate_goal_difference()
RETURNS TRIGGER AS $$
BEGIN
    NEW.goal_difference := NEW.goals_for - NEW.goals_against;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER calculate_standings_goal_difference BEFORE INSERT OR UPDATE ON standings
    FOR EACH ROW EXECUTE FUNCTION calculate_goal_difference();
