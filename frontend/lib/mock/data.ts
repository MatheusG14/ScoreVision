// ============================================
// ScoreVision - Dados mockados (USE_MOCK)
// Permite desenvolver/testar sem a API externa.
// Ative com NEXT_PUBLIC_USE_MOCK=true no .env.local
// ============================================

import type { League, Match, Standing, Team } from '@/lib/api'

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true'

const hoje = () => new Date().toISOString().split('T')[0]
const em = (dias: number, hora = '21:30') => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return `${d.toISOString().split('T')[0]}T${hora}:00.000Z`
}

// --------------------------------------------
// Ligas
// --------------------------------------------

export const mockLeagues: League[] = [
  {
    id: 1, api_id: 71, name: 'Campeonato Brasileiro Série A', name_pt: 'Brasileirão Série A',
    country: 'Brasil', country_code: 'br', logo_url: 'https://media.api-sports.io/football/leagues/71.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 2, api_id: 72, name: 'Campeonato Brasileiro Série B', name_pt: 'Brasileirão Série B',
    country: 'Brasil', country_code: 'br', logo_url: 'https://media.api-sports.io/football/leagues/72.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 3, api_id: 73, name: 'Campeonato Brasileiro Série C', name_pt: 'Brasileirão Série C',
    country: 'Brasil', country_code: 'br', logo_url: 'https://media.api-sports.io/football/leagues/73.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 4, api_id: 2, name: 'UEFA Champions League', name_pt: 'Champions League',
    country: 'Mundo', country_code: 'world', logo_url: 'https://media.api-sports.io/football/leagues/2.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 5, api_id: 13, name: 'Primeira Liga', name_pt: 'Liga Portugal',
    country: 'Portugal', country_code: 'pt', logo_url: 'https://media.api-sports.io/football/leagues/13.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 6, api_id: 140, name: 'LaLiga', name_pt: 'LaLiga',
    country: 'Espanha', country_code: 'es', logo_url: 'https://media.api-sports.io/football/leagues/140.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 7, api_id: 135, name: 'Serie A', name_pt: 'Série A Italiana',
    country: 'Itália', country_code: 'it', logo_url: 'https://media.api-sports.io/football/leagues/135.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 8, api_id: 39, name: 'Premier League', name_pt: 'Premier League',
    country: 'Inglaterra', country_code: 'gb', logo_url: 'https://media.api-sports.io/football/leagues/39.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 9, api_id: 11, name: 'Liga MX', name_pt: 'Liga MX',
    country: 'México', country_code: 'mx', logo_url: 'https://media.api-sports.io/football/leagues/11.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
  {
    id: 10, api_id: 128, name: 'Copa Libertadores', name_pt: 'Copa Libertadores',
    country: 'América do Sul', country_code: 'world', logo_url: 'https://media.api-sports.io/football/leagues/128.png',
    type: 'league', season: 2025, created_at: '', updated_at: '',
  },
]

// --------------------------------------------
// Times (apenas os que aparecem nos jogos mock)
// --------------------------------------------

const time = (
  id: number, nome: string, sigla: string, logo?: string, country = 'Brasil'
): Team => ({
  id, api_id: id, name: nome, short_name: sigla, code: sigla, logo_url: logo,
  country, created_at: '', updated_at: '',
})

export const mockTeams: Record<number, Team> = {
  1: time(1, 'Flamengo', 'FLA', 'https://media.api-sports.io/football/teams/1.png'),
  2: time(2, 'Palmeiras', 'PAL', 'https://media.api-sports.io/football/teams/2.png'),
  3: time(3, 'Corinthians', 'COR', 'https://media.api-sports.io/football/teams/3.png'),
  4: time(4, 'São Paulo', 'SAO', 'https://media.api-sports.io/football/teams/4.png'),
  5: time(5, 'Santos', 'SAN', 'https://media.api-sports.io/football/teams/5.png'),
  6: time(6, 'Fluminense', 'FLU', 'https://media.api-sports.io/football/teams/6.png'),
  7: time(7, 'Grêmio', 'GRE', 'https://media.api-sports.io/football/teams/7.png'),
  8: time(8, 'Internacional', 'INT', 'https://media.api-sports.io/football/teams/8.png'),
  9: time(9, 'Atlético Mineiro', 'CAM', 'https://media.api-sports.io/football/teams/9.png'),
  10: time(10, 'Botafogo', 'BOT', 'https://media.api-sports.io/football/teams/10.png'),
  11: time(11, 'Vasco da Gama', 'VAS', 'https://media.api-sports.io/football/teams/11.png'),
  12: time(12, 'Cruzeiro', 'CRU', 'https://media.api-sports.io/football/teams/12.png'),
  13: time(13, 'Red Bull Bragantino', 'RBB', 'https://media.api-sports.io/football/teams/13.png'),
  14: time(14, 'Bahia', 'BAH', 'https://media.api-sports.io/football/teams/14.png'),
  15: time(15, 'Vitória', 'VIT', 'https://media.api-sports.io/football/teams/15.png'),
  16: time(16, 'Coritiba', 'CFC', 'https://media.api-sports.io/football/teams/16.png'),
  100: time(100, 'Real Madrid', 'RMA', undefined, 'Espanha'),
  101: time(101, 'Barcelona', 'BAR', undefined, 'Espanha'),
  102: time(102, 'Manchester City', 'MCI', undefined, 'Inglaterra'),
  103: time(103, 'Arsenal', 'ARS', undefined, 'Inglaterra'),
  104: time(104, 'Liverpool', 'LIV', undefined, 'Inglaterra'),
  105: time(105, 'Bayern Munich', 'BAY', undefined, 'Alemanha'),
  106: time(106, 'PSG', 'PSG', undefined, 'França'),
}

// --------------------------------------------
// Jogos — gerados dinamicamente para sempre
// "funcionar" nas telas de dev
// --------------------------------------------

const jogo = (
  id: number,
  leagueId: number,
  home: number,
  away: number,
  opts: Partial<Match> = {}
): Match => {
  const h = mockTeams[home]
  const a = mockTeams[away]
  const liga = mockLeagues.find((l) => l.id === leagueId)
  return {
    id,
    api_id: id,
    league_id: leagueId,
    home_team_id: home,
    away_team_id: away,
    home_score: 0,
    away_score: 0,
    status: 'NS',
    scheduled_date: em(0),
    home_goals: 0,
    away_goals: 0,
    xg_home: 0,
    xg_away: 0,
    win_probability_home: 0.4,
    win_probability_draw: 0.3,
    win_probability_away: 0.3,
    created_at: '',
    updated_at: '',
    league_name: liga?.name_pt ?? liga?.name,
    league_logo: liga?.logo_url,
    home_team_name: h?.name,
    home_team_logo: h?.logo_url,
    away_team_name: a?.name,
    away_team_logo: a?.logo_url,
    ...opts,
  }
}

export const mockMatchesHoje: Match[] = [
  jogo(101, 1, 1, 2, { status: 'LIVE', minute: 67, home_score: 2, away_score: 1, home_goals: 2, away_goals: 1, scheduled_date: em(0, '16:00'), stadium: 'Maracanã', xg_home: 1.8, xg_away: 0.9, win_probability_home: 0.72, win_probability_draw: 0.2, win_probability_away: 0.08 }),
  jogo(102, 1, 3, 4, { status: 'HT', home_score: 0, away_score: 0, scheduled_date: em(0, '18:30'), stadium: 'Neo Química Arena' }),
  jogo(103, 1, 5, 6, { status: 'FT', home_score: 2, away_score: 2, home_goals: 2, away_goals: 2, scheduled_date: em(0, '14:00'), stadium: 'Vila Belmiro', xg_home: 1.4, xg_away: 1.6 }),
  jogo(104, 1, 7, 8, { status: 'NS', scheduled_date: em(0, '21:30'), stadium: 'Arena Beira-Rio' }),
  jogo(105, 1, 9, 10, { status: 'NS', scheduled_date: em(0, '21:30'), stadium: 'Mineirão' }),
  jogo(106, 1, 11, 12, { status: 'NS', scheduled_date: em(0, '19:00'), stadium: 'São Januário' }),
  jogo(107, 1, 13, 14, { status: 'AWD', scheduled_date: em(0, '16:00') }),
  jogo(108, 1, 15, 16, { status: 'NS', scheduled_date: em(1, '18:30') }),
  jogo(109, 4, 100, 101, { status: 'FT', home_score: 3, away_score: 2, home_goals: 3, away_goals: 2, scheduled_date: em(0, '13:00'), stadium: 'Santiago Bernabéu' }),
  jogo(110, 8, 102, 103, { status: 'LIVE', minute: 34, home_score: 1, away_score: 0, home_goals: 1, scheduled_date: em(0, '17:30'), stadium: 'Etihad Stadium', xg_home: 0.8, xg_away: 0.4 }),
  jogo(111, 2, 3, 12, { status: 'NS', scheduled_date: em(0, '20:00') }),
]

export function mockPartidasPorData(date?: string): Match[] {
  // Jogos "do dia" são os de hoje; datas passadas/futuras retornam variações
  const d = date || hoje()
  if (d === hoje()) return mockMatchesHoje
  if (d < hoje()) {
    return mockMatchesHoje.map((m, i) => ({ ...m, status: 'FT', home_score: (i % 3) + 1, away_score: i % 2 }))
  }
  return mockMatchesHoje.map((m, i) => ({ ...m, status: 'NS', scheduled_date: `${d}T${18 + (i % 3)}:00:00.000Z` }))
}

export function mockAoVivo(): Match[] {
  return mockMatchesHoje.filter((m) => m.status === 'LIVE' || m.status === 'HT')
}

// --------------------------------------------
// Classificação (Brasileirão Série A mock)
// --------------------------------------------

const standing = (
  id: number, leagueId: number, seasonId: number, pos: number,
  teamId: number, teamName: string, teamLogo: string | undefined,
  j: number, v: number, e: number, d: number, gp: number, gc: number
): Standing => ({
  id, league_id: leagueId, season_id: seasonId, team_id: teamId,
  position: pos, played: j, won: v, draw: e, lost: d,
  goals_for: gp, goals_against: gc,
  goal_difference: gp - gc, points: v * 3 + e,
  form: 'VVEDE', home_played: 0, home_won: 0, home_draw: 0, home_lost: 0,
  home_goals_for: 0, home_goals_against: 0,
  away_played: 0, away_won: 0, away_draw: 0, away_lost: 0,
  away_goals_for: 0, away_goals_against: 0,
  updated_at: '', team_name: teamName, team_logo: teamLogo,
})

export const mockStandings: Standing[] = [
  standing(1, 1, 1, 1, 2, 'Palmeiras', mockTeams[2].logo_url, 28, 18, 7, 3, 52, 21),
  standing(2, 1, 1, 2, 1, 'Flamengo', mockTeams[1].logo_url, 28, 17, 8, 3, 48, 25),
  standing(3, 1, 1, 3, 3, 'Corinthians', mockTeams[3].logo_url, 28, 15, 9, 4, 41, 24),
  standing(4, 1, 1, 4, 6, 'Fluminense', mockTeams[6].logo_url, 28, 14, 8, 6, 38, 27),
  standing(5, 1, 1, 5, 4, 'São Paulo', mockTeams[4].logo_url, 28, 13, 9, 6, 35, 26),
  standing(6, 1, 1, 6, 5, 'Santos', mockTeams[5].logo_url, 28, 12, 8, 8, 33, 30),
  standing(7, 1, 1, 7, 7, 'Grêmio', mockTeams[7].logo_url, 28, 11, 10, 7, 36, 32),
  standing(8, 1, 1, 8, 8, 'Internacional', mockTeams[8].logo_url, 28, 11, 9, 8, 34, 33),
  standing(9, 1, 1, 9, 9, 'Atlético Mineiro', mockTeams[9].logo_url, 28, 10, 9, 9, 31, 30),
  standing(10, 1, 1, 10, 10, 'Botafogo', mockTeams[10].logo_url, 28, 9, 11, 8, 30, 31),
  standing(11, 1, 1, 11, 12, 'Cruzeiro', mockTeams[12].logo_url, 28, 8, 10, 10, 28, 33),
  standing(12, 1, 1, 12, 11, 'Vasco da Gama', mockTeams[11].logo_url, 28, 8, 9, 11, 27, 35),
  standing(13, 1, 1, 13, 13, 'Red Bull Bragantino', mockTeams[13].logo_url, 28, 7, 10, 11, 25, 34),
  standing(14, 1, 1, 14, 14, 'Bahia', mockTeams[14].logo_url, 28, 6, 9, 13, 24, 38),
  standing(15, 1, 1, 15, 15, 'Vitória', mockTeams[15].logo_url, 28, 5, 8, 15, 22, 40),
  standing(16, 1, 1, 16, 16, 'Coritiba', mockTeams[16].logo_url, 28, 4, 7, 17, 19, 43),
  standing(17, 1, 1, 17, 17, 'Atlético Goianiense', undefined, 28, 3, 6, 19, 15, 48),
  standing(18, 1, 1, 18, 18, 'Mirassol', undefined, 28, 2, 5, 21, 12, 52),
  standing(19, 1, 1, 19, 19, 'Chapecoense', undefined, 28, 1, 4, 23, 10, 58),
  standing(20, 1, 1, 20, 20, 'Juventude', undefined, 28, 0, 3, 25, 8, 64),
]

export function mockClassificacao(ligaId: number): Standing[] {
  return ligaId === 1 ? mockStandings : []
}

// --------------------------------------------
// Detalhe de jogo (eventos/estatísticas/escalações)
// --------------------------------------------

export function mockDetalheJogo(matchId: number) {
  const m = mockMatchesHoje.find((x) => x.id === matchId) ?? mockMatchesHoje[0]
  return {
    match: m,
    eventos: [
      { id: 1, match_id: m.id, elapsed: 12, team_id: m.home_team_id, player_name: `${m.home_team_name?.split(' ')[0]} Atacante`, type: 'Card', detail: 'Yellow Card', team_name: m.home_team_name, team_logo: m.home_team_logo },
      { id: 2, match_id: m.id, elapsed: 34, team_id: m.away_team_id, player_name: `${m.away_team_name?.split(' ')[0]} Meia`, type: 'Goal', detail: 'Normal Goal', team_name: m.away_team_name, team_logo: m.away_team_logo },
      { id: 3, match_id: m.id, elapsed: 58, team_id: m.home_team_id, player_name: `${m.home_team_name?.split(' ')[0]} Atacante`, type: 'Goal', detail: 'Normal Goal', team_name: m.home_team_name, team_logo: m.home_team_logo },
      { id: 4, match_id: m.id, elapsed: 61, team_id: m.home_team_id, player_name: `${m.home_team_name?.split(' ')[0]} Atacante`, type: 'Goal', detail: 'Penalty', team_name: m.home_team_name, team_logo: m.home_team_logo },
      { id: 5, match_id: m.id, elapsed: 70, team_id: m.home_team_id, player_name: `${m.home_team_name?.split(' ')[0]} Reserva`, type: 'subst', detail: 'Substitution 1', team_name: m.home_team_name, team_logo: m.home_team_logo },
    ],
    statistics: [
      mkStat(m, 'possession', 58, 42), mkStat(m, 'shots_total', 14, 9), mkStat(m, 'shots_on_goal', 6, 3),
      mkStat(m, 'corners', 7, 4), mkStat(m, 'fouls', 11, 14), mkStat(m, 'yellow_cards', 2, 3),
      mkStat(m, 'passes_total', 512, 438), mkStat(m, 'passes_accuracy', 87, 81),
    ],
    lineups: [
      mkLineup(m, m.home_team_id!, m.home_team_name, m.home_team_logo, '4-3-3'),
      mkLineup(m, m.away_team_id!, m.away_team_name, m.away_team_logo, '4-2-3-1'),
    ],
    shots: [],
  }
}

function mkStat(m: Match, key: string, casa: number, fora: number) {
  const nomes: Record<string, string> = {
    possession: 'Posse de bola', shots_total: 'Finalizações', shots_on_goal: 'Chutes no gol',
    corners: 'Escanteios', fouls: 'Faltas', yellow_cards: 'Cartões amarelos',
    passes_total: 'Passes', passes_accuracy: 'Precisão de passes',
  }
  const campo: Record<string, string> = {
    possession: 'possession', shots_total: 'shots_total', shots_on_goal: 'shots_on_goal',
    corners: 'corners', fouls: 'fouls', yellow_cards: 'yellow_cards',
    passes_total: 'passes_total', passes_accuracy: 'passes_accuracy',
  }
  return [
    { id: 0, match_id: m.id, team_id: m.home_team_id, [campo[key]]: casa, team_name: m.home_team_name, team_logo: m.home_team_logo },
    { id: 0, match_id: m.id, team_id: m.away_team_id, [campo[key]]: fora, team_name: m.away_team_name, team_logo: m.away_team_logo },
  ]
}

function mkLineup(m: Match, teamId: number, teamName?: string, teamLogo?: string, formacao = '4-4-2') {
  const nomes = ['Goleiro', 'Lateral Direito', 'Zagueiro', 'Zagueiro', 'Lateral Esquerdo', 'Meia', 'Meia', 'Meia', 'Ponta', 'Ponta', 'Atacante']
  return {
    id: teamId, match_id: m.id, team_id: teamId, formation: formacao,
    team_name: teamName, coach_name: 'Técnico Mock',
    players: nomes.map((pos, i) => ({
      id: teamId * 100 + i, lineup_id: teamId, player_id: teamId * 100 + i,
      position: pos, shirt_number: i + 1, is_starting: true, captain: i === 10,
      player_name: `${teamName?.split(' ')[0] ?? 'Jogador'} ${pos}`,
    })),
  }
}
