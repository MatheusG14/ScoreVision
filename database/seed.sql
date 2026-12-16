-- ============================================
-- ScoreVision - Seed Data (Dados de Exemplo)
-- ============================================
-- Dados fictícios para testes e desenvolvimento
-- ============================================

-- Limpar dados existentes em ordem reversa de dependência
TRUNCATE TABLE insights, momentum_windows, shots, lineup_players, lineups, match_statistics, match_events, matches, top_scorers, standings, coaches, players, teams, seasons, leagues RESTART IDENTITY CASCADE;

-- Inserir campeonatos
INSERT INTO leagues (id, api_id, name, name_pt, country, country_code, flag_url, logo_url, type, season) VALUES
(1, 71, 'Serie A', 'Brasileirão Série A', 'Brazil', 'BRA', 'https://flagcdn.com/w40/br.png', 'https://media.api-sports.io/football/leagues/71.png', 'League', 2024),
(2, 72, 'Serie B', 'Brasileirão Série B', 'Brazil', 'BRA', 'https://flagcdn.com/w40/br.png', 'https://media.api-sports.io/football/leagues/72.png', 'League', 2024),
(3, 73, 'Copa do Brasil', 'Copa do Brasil', 'Brazil', 'BRA', 'https://flagcdn.com/w40/br.png', 'https://media.api-sports.io/football/leagues/73.png', 'Cup', 2024),
(4, 39, 'Premier League', 'Premier League', 'England', 'ENG', 'https://flagcdn.com/w40/gb.png', 'https://media.api-sports.io/football/leagues/39.png', 'League', 2024),
(5, 140, 'La Liga', 'La Liga', 'Spain', 'ESP', 'https://flagcdn.com/w40/es.png', 'https://media.api-sports.io/football/leagues/140.png', 'League', 2024),
(6, 78, 'Bundesliga', 'Bundesliga', 'Germany', 'DEU', 'https://flagcdn.com/w40/de.png', 'https://media.api-sports.io/football/leagues/78.png', 'League', 2024),
(7, 61, 'Ligue 1', 'Ligue 1', 'France', 'FRA', 'https://flagcdn.com/w40/fr.png', 'https://media.api-sports.io/football/leagues/61.png', 'League', 2024),
(8, 135, 'Serie A (Italy)', 'Serie A', 'Italy', 'ITA', 'https://flagcdn.com/w40/it.png', 'https://media.api-sports.io/football/leagues/135.png', 'League', 2024),
(9, 3, 'UEFA Champions League', 'Liga dos Campeões', 'Europe', 'UEFA', 'https://flagcdn.com/w40/eu.png', 'https://media.api-sports.io/football/leagues/2.png', 'International', 2024);

-- Atualizar sequence de leagues
SELECT setval('leagues_id_seq', (SELECT MAX(id) FROM leagues));

-- Inserir temporadas
INSERT INTO seasons (id, league_id, year, start_date, end_date, current) VALUES
(1, 1, 2024, '2024-04-14', '2024-12-08', TRUE),
(2, 2, 2024, '2024-04-20', '2024-12-01', TRUE),
(3, 3, 2024, '2024-04-21', '2024-11-24', TRUE),
(4, 4, 2024, '2024-08-17', '2025-05-25', TRUE),
(5, 5, 2024, '2024-08-25', '2025-05-25', TRUE),
(6, 6, 2024, '2024-08-23', '2025-05-17', TRUE),
(7, 7, 2024, '2024-08-16', '2025-05-17', TRUE),
(8, 8, 2024, '2024-08-18', '2025-05-25', TRUE),
(9, 9, 2024, '2024-09-17', '2025-05-31', TRUE);

SELECT setval('seasons_id_seq', (SELECT MAX(id) FROM seasons));

-- Inserir times brasileiros (usando id fixo correspondente ao api_id para consistência)
INSERT INTO teams (id, api_id, name, name_pt, short_name, code, logo_url, country, founded, venue_name, venue_city, venue_capacity) VALUES
(120, 120, 'Sao Paulo', 'São Paulo', 'São Paulo', 'SAO', 'https://media.api-sports.io/football/teams/120.png', 'Brazil', 1930, 'Estádio do Morumbi', 'São Paulo', 66795),
(121, 121, 'Santos', 'Santos', 'Santos', 'SAN', 'https://media.api-sports.io/football/teams/121.png', 'Brazil', 1912, 'Estádio Urbano Caldeira', 'Santos', 16068),
(122, 122, 'Corinthians', 'Corinthians', 'Corinthians', 'COR', 'https://media.api-sports.io/football/teams/122.png', 'Brazil', 1910, 'Neo Química Arena', 'São Paulo', 49205),
(123, 123, 'Palmeiras', 'Palmeiras', 'Palmeiras', 'PAL', 'https://media.api-sports.io/football/teams/123.png', 'Brazil', 1914, 'Allianz Parque', 'São Paulo', 43713),
(124, 124, 'Flamengo', 'Flamengo', 'Flamengo', 'FLA', 'https://media.api-sports.io/football/teams/124.png', 'Brazil', 1895, 'Maracanã', 'Rio de Janeiro', 78838),
(125, 125, 'Fluminense', 'Fluminense', 'Fluminense', 'FLU', 'https://media.api-sports.io/football/teams/125.png', 'Brazil', 1902, 'Maracanã', 'Rio de Janeiro', 78838),
(126, 126, 'Vasco', 'Vasco da Gama', 'Vasco', 'VAS', 'https://media.api-sports.io/football/teams/126.png', 'Brazil', 1898, 'Estádio São Januário', 'Rio de Janeiro', 21880),
(127, 127, 'Botafogo', 'Botafogo', 'Botafogo', 'BOT', 'https://media.api-sports.io/football/teams/127.png', 'Brazil', 1904, 'Estádio Nilton Santos', 'Rio de Janeiro', 46831),
(128, 128, 'Cruzeiro', 'Cruzeiro', 'Cruzeiro', 'CRU', 'https://media.api-sports.io/football/teams/128.png', 'Brazil', 1921, 'Estádio Mineirão', 'Belo Horizonte', 61846),
(129, 129, 'Atletico Mineiro', 'Atlético Mineiro', 'Atlético', 'CAM', 'https://media.api-sports.io/football/teams/129.png', 'Brazil', 1908, 'Estádio MRV', 'Belo Horizonte', 46000),
(130, 130, 'Internacional', 'Internacional', 'Internacional', 'INT', 'https://media.api-sports.io/football/teams/130.png', 'Brazil', 1903, 'Estádio Beira-Rio', 'Porto Alegre', 50842),
(131, 131, 'Gremio', 'Grêmio', 'Grêmio', 'GRE', 'https://media.api-sports.io/football/teams/131.png', 'Brazil', 1903, 'Arena do Grêmio', 'Porto Alegre', 55662),
(132, 132, 'Athletico Paranaense', 'Athletico Paranaense', 'Athletico', 'CAP', 'https://media.api-sports.io/football/teams/132.png', 'Brazil', 1924, 'Ligga Arena', 'Curitiba', 42372),
(133, 133, 'Bahia', 'Bahia', 'Bahia', 'BAH', 'https://media.api-sports.io/football/teams/133.png', 'Brazil', 1931, 'Arena Fonte Nova', 'Salvador', 47907),
(134, 134, 'Fortaleza', 'Fortaleza', 'Fortaleza', 'FOR', 'https://media.api-sports.io/football/teams/134.png', 'Brazil', 1918, 'Castelão', 'Fortaleza', 63903),
(135, 135, 'Ceara', 'Ceará', 'Ceará', 'CEA', 'https://media.api-sports.io/football/teams/135.png', 'Brazil', 1914, 'Castelão', 'Fortaleza', 63903),
(136, 136, 'Atletico Goianiense', 'Atlético Goianiense', 'Atlético-GO', 'ACG', 'https://media.api-sports.io/football/teams/136.png', 'Brazil', 1937, 'Estádio Antônio Accioly', 'Goiânia', 12000),
(137, 137, 'Vitoria', 'Vitória', 'Vitória', 'VIT', 'https://media.api-sports.io/football/teams/137.png', 'Brazil', 1899, 'Estádio Barradão', 'Salvador', 32000),
(138, 138, 'Cuiaba', 'Cuiabá', 'Cuiabá', 'CUI', 'https://media.api-sports.io/football/teams/138.png', 'Brazil', 2001, 'Arena Pantanal', 'Cuiabá', 44097),
(139, 139, 'Juventude', 'Juventude', 'Juventude', 'JUV', 'https://media.api-sports.io/football/teams/139.png', 'Brazil', 1913, 'Estádio Alfredo Jaconi', 'Caxias do Sul', 30000);

-- Inserir times europeus
INSERT INTO teams (id, api_id, name, name_pt, short_name, code, logo_url, country, founded, venue_name, venue_city, venue_capacity) VALUES
(40, 40, 'Arsenal', 'Arsenal', 'Arsenal', 'ARS', 'https://media.api-sports.io/football/teams/40.png', 'England', 1886, 'Emirates Stadium', 'London', 60704),
(42, 42, 'Chelsea', 'Chelsea', 'Chelsea', 'CHE', 'https://media.api-sports.io/football/teams/42.png', 'England', 1905, 'Stamford Bridge', 'London', 40342),
(49, 49, 'Liverpool', 'Liverpool', 'Liverpool', 'LIV', 'https://media.api-sports.io/football/teams/49.png', 'England', 1892, 'Anfield', 'Liverpool', 54074),
(33, 33, 'Manchester United', 'Manchester United', 'Man United', 'MUN', 'https://media.api-sports.io/football/teams/33.png', 'England', 1878, 'Old Trafford', 'Manchester', 74310),
(50, 50, 'Manchester City', 'Manchester City', 'Man City', 'MCI', 'https://media.api-sports.io/football/teams/50.png', 'England', 1880, 'Etihad Stadium', 'Manchester', 55097),
(529, 529, 'Barcelona', 'Barcelona', 'Barcelona', 'BAR', 'https://media.api-sports.io/football/teams/529.png', 'Spain', 1899, 'Spotify Camp Nou', 'Barcelona', 99354),
(541, 541, 'Real Madrid', 'Real Madrid', 'Real Madrid', 'RMA', 'https://media.api-sports.io/football/teams/541.png', 'Spain', 1902, 'Santiago Bernabéu', 'Madrid', 81044),
(157, 157, 'Bayern Munich', 'Bayern Munique', 'Bayern', 'BAY', 'https://media.api-sports.io/football/teams/157.png', 'Germany', 1900, 'Allianz Arena', 'Munich', 75000),
(490, 490, 'Borussia Dortmund', 'Borussia Dortmund', 'Dortmund', 'DOR', 'https://media.api-sports.io/football/teams/490.png', 'Germany', 1909, 'Signal Iduna Park', 'Dortmund', 81365),
(80, 80, 'Paris Saint Germain', 'Paris Saint-Germain', 'PSG', 'PSG', 'https://media.api-sports.io/football/teams/80.png', 'France', 1970, 'Parc des Princes', 'Paris', 47929),
(492, 492, 'Juventus', 'Juventus', 'Juventus', 'JUV', 'https://media.api-sports.io/football/teams/492.png', 'Italy', 1897, 'Allianz Stadium', 'Turin', 41507),
(489, 489, 'Inter Milan', 'Internazionale', 'Inter', 'INT', 'https://media.api-sports.io/football/teams/489.png', 'Italy', 1908, 'San Siro', 'Milan', 80018);

SELECT setval('teams_id_seq', (SELECT MAX(id) FROM teams));

-- Inserir jogadores brasileiros (usando id fixo correspondente ao api_id)
INSERT INTO players (id, api_id, team_id, name, photo_url, nationality, nationality_code, birth_date, age, position, shirt_number) VALUES
(1001, 1001, 120, 'Lucas Moura', 'https://media.api-sports.io/football/players/1001.png', 'Brazil', 'BRA', '1992-08-11', 32, 'MF', 7),
(1002, 1002, 120, 'Rafinha', 'https://media.api-sports.io/football/players/1002.png', 'Brazil', 'BRA', '1985-09-07', 39, 'DF', 22),
(1003, 1003, 120, 'James Rodríguez', 'https://media.api-sports.io/football/players/1003.png', 'Colombia', 'COL', '1991-07-12', 33, 'MF', 19),
(1004, 1004, 121, 'Marcos Leonardo', 'https://media.api-sports.io/football/players/1004.png', 'Brazil', 'BRA', '2003-05-24', 21, 'FW', 9),
(1005, 1005, 122, 'Hugo Souza', 'https://media.api-sports.io/football/players/1005.png', 'Brazil', 'BRA', '1999-02-06', 25, 'GK', 1),
(1006, 1006, 122, 'Ramon', 'https://media.api-sports.io/football/players/1006.png', 'Brazil', 'BRA', '2000-06-02', 24, 'DF', 4),
(1007, 1007, 123, 'Endrick', 'https://media.api-sports.io/football/players/1007.png', 'Brazil', 'BRA', '2006-07-21', 18, 'FW', 9),
(1008, 1008, 123, 'Rony', 'https://media.api-sports.io/football/players/1008.png', 'Brazil', 'BRA', '1995-05-11', 29, 'FW', 11),
(1009, 1009, 124, 'Gabriel Barbosa', 'https://media.api-sports.io/football/players/1009.png', 'Brazil', 'BRA', '1996-08-30', 28, 'FW', 9),
(1010, 1010, 124, 'Bruno Henrique', 'https://media.api-sports.io/football/players/1010.png', 'Brazil', 'BRA', '1990-12-29', 33, 'FW', 27),
(1011, 1011, 125, 'German Cano', 'https://media.api-sports.io/football/players/1011.png', 'Argentina', 'ARG', '1988-01-02', 36, 'FW', 29),
(1012, 1012, 125, 'Manoel', 'https://media.api-sports.io/football/players/1012.png', 'Brazil', 'BRA', '1991-02-06', 33, 'FW', 11),
(1013, 1013, 126, 'Pablo Vegetti', 'https://media.api-sports.io/football/players/1013.png', 'Argentina', 'ARG', '1988-10-15', 36, 'FW', 9),
(1014, 1014, 126, 'Igor Jesus', 'https://media.api-sports.io/football/players/1014.png', 'Brazil', 'BRA', '1997-02-26', 27, 'FW', 11),
(1015, 1015, 127, 'Tiquinho Soares', 'https://media.api-sports.io/football/players/1015.png', 'Brazil', 'BRA', '1991-01-17', 33, 'FW', 9),
(1016, 1016, 127, 'Gregory', 'https://media.api-sports.io/football/players/1016.png', 'Brazil', 'BRA', '1998-03-16', 26, 'FW', 18),
(1017, 1017, 128, 'Rafael Gomes', 'https://media.api-sports.io/football/players/1017.png', 'Brazil', 'BRA', '1990-12-06', 33, 'FW', 9),
(1018, 1018, 128, 'Luvannor', 'https://media.api-sports.io/football/players/1018.png', 'Brazil', 'BRA', '1990-05-19', 34, 'FW', 21),
(1019, 1019, 129, 'Paulinho', 'https://media.api-sports.io/football/players/1019.png', 'Brazil', 'BRA', '1994-07-15', 30, 'FW', 9),
(1020, 1020, 129, 'Hulk', 'https://media.api-sports.io/football/players/1020.png', 'Brazil', 'BRA', '1986-07-25', 38, 'FW', 7),
(1021, 1021, 130, 'Wesley', 'https://media.api-sports.io/football/players/1021.png', 'Brazil', 'BRA', '2000-03-11', 24, 'FW', 11),
(1022, 1022, 130, 'Merquinho', 'https://media.api-sports.io/football/players/1022.png', 'Brazil', 'BRA', '2003-03-24', 21, 'FW', 9),
(1023, 1023, 131, 'Evanilson', 'https://media.api-sports.io/football/players/1023.png', 'Brazil', 'BRA', '1999-10-10', 25, 'FW', 9),
(1024, 1024, 131, 'Luiz Henrique', 'https://media.api-sports.io/football/players/1024.png', 'Brazil', 'BRA', '2001-01-23', 23, 'FW', 11),
(1025, 1025, 133, 'Kayke', 'https://media.api-sports.io/football/players/1025.png', 'Brazil', 'BRA', '1997-04-10', 27, 'FW', 9),
(1026, 1026, 133, 'Arthur Caíke', 'https://media.api-sports.io/football/players/1026.png', 'Brazil', 'BRA', '1998-06-15', 26, 'FW', 29),
(1027, 1027, 134, 'Yago Pikachu', 'https://media.api-sports.io/football/players/1027.png', 'Brazil', 'BRA', '1995-05-05', 29, 'FW', 7),
(1028, 1028, 134, 'Titi', 'https://media.api-sports.io/football/players/1028.png', 'Brazil', 'BRA', '1993-03-12', 31, 'FW', 11);

-- Inserir jogadores europeus
INSERT INTO players (id, api_id, team_id, name, photo_url, nationality, nationality_code, birth_date, age, position, shirt_number) VALUES
(2001, 2001, 40, 'Bukayo Saka', 'https://media.api-sports.io/football/players/2001.png', 'England', 'ENG', '2001-09-05', 23, 'FW', 7),
(2002, 2002, 42, 'Cole Palmer', 'https://media.api-sports.io/football/players/2002.png', 'England', 'ENG', '2002-05-06', 22, 'MF', 20),
(2003, 2003, 49, 'Mohamed Salah', 'https://media.api-sports.io/football/players/2003.png', 'Egypt', 'EGY', '1992-06-15', 32, 'FW', 11),
(2004, 2004, 33, 'Bruno Fernandes', 'https://media.api-sports.io/football/players/2004.png', 'Portugal', 'POR', '1994-09-08', 30, 'MF', 8),
(2005, 2005, 50, 'Erling Haaland', 'https://media.api-sports.io/football/players/2005.png', 'Norway', 'NOR', '2000-07-21', 24, 'FW', 9),
(2006, 2006, 529, 'Robert Lewandowski', 'https://media.api-sports.io/football/players/2006.png', 'Poland', 'POL', '1988-08-21', 36, 'FW', 9),
(2007, 2007, 541, 'Vinicius Junior', 'https://media.api-sports.io/football/players/2007.png', 'Brazil', 'BRA', '2000-07-12', 24, 'FW', 7),
(2008, 2008, 157, 'Harry Kane', 'https://media.api-sports.io/football/players/2008.png', 'England', 'ENG', '1993-07-28', 31, 'FW', 9),
(2009, 2009, 490, 'Serhou Guirassy', 'https://media.api-sports.io/football/players/2009.png', 'Guinea', 'GUI', '1996-03-12', 28, 'FW', 9),
(2010, 2010, 80, 'Kylian Mbappé', 'https://media.api-sports.io/football/players/2010.png', 'France', 'FRA', '1998-12-20', 25, 'FW', 7),
(2011, 2011, 492, 'Dusan Vlahovic', 'https://media.api-sports.io/football/players/2011.png', 'Serbia', 'SRB', '2000-01-28', 24, 'FW', 9),
(2012, 2012, 489, 'Lautaro Martínez', 'https://media.api-sports.io/football/players/2012.png', 'Argentina', 'ARG', '1997-08-22', 27, 'FW', 10);

SELECT setval('players_id_seq', (SELECT MAX(id) FROM players));

-- Inserir técnicos
INSERT INTO coaches (id, api_id, team_id, name, nationality, birth_date, age) VALUES
(3001, 3001, 120, 'Luis Zubeldía', 'Argentina', '1981-01-13', 43),
(3002, 3002, 121, 'Fábio Carille', 'Brazil', '1973-09-26', 51),
(3003, 3003, 122, 'Ramón Díaz', 'Argentina', '1959-12-29', 64),
(3004, 3004, 123, 'Abel Ferreira', 'Portugal', '1978-12-22', 45),
(3005, 3005, 124, 'Filipe Luís', 'Brazil', '1985-08-09', 39),
(3006, 3006, 125, 'Mano Menezes', 'Brazil', '1962-06-11', 62),
(3007, 3007, 126, 'Rafael Paiva', 'Brazil', '1973-03-07', 51),
(3008, 3008, 127, 'Artur Jorge', 'Portugal', '1972-01-01', 52),
(3009, 3009, 128, 'Fernando Diniz', 'Brazil', '1974-03-27', 50),
(3010, 3010, 129, 'Gabriel Milito', 'Argentina', '1981-09-07', 43),
(3011, 3011, 130, 'Roger Machado', 'Brazil', '1975-04-07', 49),
(3012, 3012, 131, 'Renato Gaúcho', 'Brazil', '1962-09-09', 62),
(3013, 3013, 40, 'Mikel Arteta', 'Spain', '1982-03-29', 42),
(3014, 3014, 42, 'Enzo Maresca', 'Italy', '1980-02-10', 44),
(3015, 3015, 49, 'Arne Slot', 'Netherlands', '1978-09-17', 46),
(3016, 3016, 33, 'Ruben Amorim', 'Portugal', '1985-01-27', 39),
(3017, 3017, 50, 'Pep Guardiola', 'Spain', '1971-01-18', 53),
(3018, 3018, 529, 'Hansi Flick', 'Germany', '1965-02-24', 59),
(3019, 3019, 541, 'Carlo Ancelotti', 'Italy', '1959-06-10', 65),
(3020, 3020, 157, 'Vincent Kompany', 'Belgium', '1986-04-10', 38),
(3021, 3021, 490, 'Nuri Sahin', 'Turkey', '1988-09-05', 36),
(3022, 3022, 80, 'Luis Enrique', 'Spain', '1970-05-08', 54),
(3023, 3023, 492, 'Thiago Motta', 'Italy', '1982-08-28', 42),
(3024, 3024, 489, 'Simone Inzaghi', 'Italy', '1976-04-05', 48);

SELECT setval('coaches_id_seq', (SELECT MAX(id) FROM coaches));

-- Inserir partidas de exemplo (Série A 2024)
INSERT INTO matches (id, api_id, league_id, season_id, home_team_id, away_team_id, status, scheduled_date, start_date, stadium, referee, home_formation, away_formation, home_score, away_score, home_half_time_score, away_half_time_score, minute, elapsed_time, finished_date, xg_home, xg_away, win_probability_home, win_probability_draw, win_probability_away) VALUES
(1, 10001, 1, 1, 120, 121, 'FT', '2024-11-16 16:00:00-03', '2024-11-16 16:00:00-03', 'Estádio do Morumbi', 'Wilton Pereira Sampaio', '4-3-3', '4-2-3-1', 2, 1, 1, 0, 90, 90, '2024-11-16 18:00:00-03', 1.650, 0.820, 0.75, 0.15, 0.10),
(2, 10002, 1, 1, 122, 123, 'FT', '2024-11-16 18:30:00-03', '2024-11-16 18:30:00-03', 'Neo Química Arena', 'Raphael Claus', '4-2-3-1', '4-3-3', 1, 1, 0, 1, 90, 90, '2024-11-16 20:30:00-03', 1.100, 1.250, 0.25, 0.50, 0.25),
(3, 10003, 1, 1, 124, 125, 'FT', '2024-11-16 19:00:00-03', '2024-11-16 19:00:00-03', 'Maracanã', 'Braulio da Silva Machado', '4-3-3', '4-2-3-1', 3, 0, 2, 0, 90, 90, '2024-11-16 21:00:00-03', 2.450, 0.400, 0.90, 0.08, 0.02),
(4, 10004, 1, 1, 126, 127, 'LIVE', '2024-11-16 20:00:00-03', '2024-11-16 20:00:00-03', 'Estádio São Januário', 'Rodrigo Guarizo', '4-3-3', '4-2-3-1', 1, 0, 1, 0, 67, 67, NULL, 0.950, 0.600, 0.65, 0.25, 0.10),
(5, 10005, 1, 1, 128, 129, 'NS', '2024-11-17 16:00:00-03', NULL, 'Estádio Mineirão', 'Anderson Daronco', '4-2-3-1', '4-3-3', 0, 0, NULL, NULL, NULL, NULL, NULL, 0.000, 0.000, 0.40, 0.30, 0.30),
(6, 10006, 1, 1, 130, 131, 'NS', '2024-11-17 18:30:00-03', NULL, 'Estádio Beira-Rio', 'Paulo Roberto Alves', '4-3-3', '4-2-3-1', 0, 0, NULL, NULL, NULL, NULL, NULL, 0.000, 0.000, 0.45, 0.30, 0.25),
(7, 10007, 1, 1, 132, 133, 'NS', '2024-11-17 19:00:00-03', NULL, 'Ligga Arena', 'Igor Benevenuto', '4-2-3-1', '4-3-3', 0, 0, NULL, NULL, NULL, NULL, NULL, 0.000, 0.000, 0.38, 0.32, 0.30),
(8, 10008, 1, 1, 134, 135, 'NS', '2024-11-17 20:00:00-03', NULL, 'Castelão', 'Luiz Flávio de Oliveira', '4-3-3', '4-2-3-1', 0, 0, NULL, NULL, NULL, NULL, NULL, 0.000, 0.000, 0.42, 0.30, 0.28);

SELECT setval('matches_id_seq', (SELECT MAX(id) FROM matches));

-- Inserir eventos da partida ao vivo (Vasco x Botafogo)
INSERT INTO match_events (match_id, api_id, elapsed, team_id, player_id, type, detail, is_home) VALUES
(4, 50001, 23, 126, 1013, 'Goal', 'Normal Goal', TRUE),
(4, 50002, 45, 126, NULL, 'Card', 'Yellow Card', TRUE),
(4, 50003, 55, 127, NULL, 'Card', 'Yellow Card', FALSE),
(4, 50004, 62, 126, NULL, 'Substitution', 'Player Out', TRUE);

-- Inserir eventos da partida finalizada (São Paulo x Santos)
INSERT INTO match_events (match_id, api_id, elapsed, team_id, player_id, assist_player_id, type, detail, is_home) VALUES
(1, 60001, 15, 120, 1001, 1002, 'Goal', 'Normal Goal', TRUE),
(1, 60002, 45, 120, NULL, NULL, 'Card', 'Yellow Card', TRUE),
(1, 60003, 58, 121, 1004, NULL, 'Goal', 'Normal Goal', FALSE),
(1, 60004, 78, 120, 1003, 1001, 'Goal', 'Normal Goal', TRUE),
(1, 60005, 89, 121, NULL, NULL, 'Card', 'Yellow Card', FALSE);

-- Inserir eventos da partida finalizada (Flamengo x Fluminense)
INSERT INTO match_events (match_id, api_id, elapsed, team_id, player_id, assist_player_id, type, detail, is_home) VALUES
(3, 70001, 12, 124, 1009, 1010, 'Goal', 'Normal Goal', TRUE),
(3, 70002, 34, 124, 1009, 1010, 'Goal', 'Normal Goal', TRUE),
(3, 70003, 67, 124, 1010, 1009, 'Goal', 'Normal Goal', TRUE);

-- Inserir estatísticas das partidas
INSERT INTO match_statistics (match_id, team_id, possession, shots_total, shots_on_goal, passes_total, passes_accuracy, fouls, corners, offsides, yellow_cards, red_cards) VALUES
(1, 120, 55, 18, 7, 420, 85, 12, 5, 2, 2, 0),
(1, 121, 45, 12, 4, 340, 82, 10, 3, 3, 1, 0),
(3, 124, 58, 22, 10, 480, 88, 8, 6, 1, 1, 0),
(3, 125, 42, 8, 2, 320, 78, 14, 2, 4, 2, 0),
(4, 126, 52, 15, 5, 350, 84, 11, 4, 2, 1, 0),
(4, 127, 48, 10, 3, 330, 80, 9, 2, 1, 1, 0);

-- Inserir escalações
INSERT INTO lineups (id, match_id, team_id, formation, coach_id) VALUES
(1, 1, 120, '4-3-3', 3001),
(2, 1, 121, '4-2-3-1', 3002),
(3, 4, 126, '4-3-3', 3007),
(4, 4, 127, '4-2-3-1', 3008);

SELECT setval('lineups_id_seq', (SELECT MAX(id) FROM lineups));

-- Inserir jogadores na escalação (São Paulo)
INSERT INTO lineup_players (lineup_id, player_id, position, shirt_number, is_starting, captain, rating, minutes_played) VALUES
(1, 1002, 'DF', 22, TRUE, TRUE, 7.2, 90),
(1, 1001, 'MF', 7, TRUE, FALSE, 8.5, 90),
(1, 1003, 'MF', 19, TRUE, FALSE, 7.8, 90);

-- Inserir jogadores na escalação (Santos)
INSERT INTO lineup_players (lineup_id, player_id, position, shirt_number, is_starting, captain, rating, minutes_played) VALUES
(2, 1004, 'FW', 9, TRUE, TRUE, 7.5, 90);

-- Inserir jogadores na escalação (Vasco)
INSERT INTO lineup_players (lineup_id, player_id, position, shirt_number, is_starting, captain, rating, minutes_played) VALUES
(3, 1013, 'FW', 9, TRUE, TRUE, 7.5, 67);

-- Inserir chutes (shot map)
INSERT INTO shots (match_id, team_id, player_id, minute, is_home, x, y, xg, situation, body_part, outcome) VALUES
(1, 120, 1001, 15, TRUE, 85, 50, 0.35, 'Open play', 'Right foot', 'Goal'),
(1, 121, 1004, 58, FALSE, 82, 48, 0.28, 'Open play', 'Left foot', 'Goal'),
(1, 120, 1003, 78, TRUE, 88, 52, 0.42, 'Open play', 'Right foot', 'Goal'),
(3, 124, 1009, 12, TRUE, 84, 45, 0.25, 'Open play', 'Right foot', 'Goal'),
(3, 124, 1009, 34, TRUE, 86, 55, 0.30, 'Counter attack', 'Left foot', 'Goal'),
(3, 124, 1010, 67, TRUE, 90, 50, 0.45, 'Open play', 'Right foot', 'Goal'),
(4, 126, 1013, 23, TRUE, 83, 48, 0.32, 'Open play', 'Right foot', 'Goal');

-- Inserir classificação (Série A 2024)
INSERT INTO standings (league_id, season_id, team_id, position, played, won, draw, lost, goals_for, goals_against, points, form) VALUES
(1, 1, 123, 1, 33, 21, 7, 5, 58, 22, 70, 'WWWDW'),
(1, 1, 124, 2, 33, 20, 8, 5, 56, 24, 68, 'WWWDW'),
(1, 1, 125, 3, 33, 19, 9, 5, 52, 26, 66, 'WWDWW'),
(1, 1, 127, 4, 33, 18, 9, 6, 50, 28, 63, 'WDWWW'),
(1, 1, 129, 5, 33, 17, 10, 6, 48, 27, 61, 'WDWWD'),
(1, 1, 120, 6, 33, 16, 9, 8, 45, 30, 57, 'WDWWD'),
(1, 1, 126, 7, 33, 15, 9, 9, 42, 31, 54, 'WWLDW'),
(1, 1, 128, 8, 33, 14, 10, 9, 40, 33, 52, 'WDLDW'),
(1, 1, 130, 9, 33, 13, 11, 9, 38, 32, 50, 'LDWWD'),
(1, 1, 131, 10, 33, 12, 11, 10, 36, 34, 47, 'LWDWL'),
(1, 1, 133, 11, 33, 11, 10, 12, 35, 38, 43, 'WDLLW'),
(1, 1, 134, 12, 33, 10, 10, 13, 33, 39, 40, 'LLWDL'),
(1, 1, 121, 13, 33, 9, 9, 15, 30, 42, 36, 'LDLWL'),
(1, 1, 132, 14, 33, 8, 9, 16, 28, 44, 33, 'DLLDL'),
(1, 1, 135, 15, 33, 7, 8, 18, 26, 47, 29, 'LDLLD');

-- Inserir artilheiros (Série A 2024)
INSERT INTO top_scorers (league_id, season_id, player_id, team_id, goals, assists, penalties, matches, minutes) VALUES
(1, 1, 1009, 124, 18, 5, 4, 30, 2540),
(1, 1, 1013, 126, 16, 2, 3, 29, 2480),
(1, 1, 1020, 129, 15, 7, 5, 28, 2350),
(1, 1, 1015, 127, 14, 4, 2, 27, 2200),
(1, 1, 1011, 125, 13, 1, 1, 26, 2150);
