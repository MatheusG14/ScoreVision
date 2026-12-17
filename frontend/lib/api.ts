// ============================================
// ScoreVision - Cliente da API REST
// ============================================

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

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
  scheduled_date: string;
  start_date?: string;
  finished_date?: string;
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
  created_at: string;
  updated_at: string;
  league_name?: string;
  league_flag?: string;
  league_logo?: string;
  home_team_name?: string;
  home_team_logo?: string;
  away_team_name?: string;
  away_team_logo?: string;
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
  created_at: string;
  updated_at: string;
  team_name?: string;
  team_logo?: string;
  player_name?: string;
  player_photo?: string;
  assist_player_name?: string;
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
  created_at: string;
  updated_at: string;
  team_name?: string;
  team_logo?: string;
}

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
  created_at: string;
  updated_at: string;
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
  created_at: string;
  updated_at: string;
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
  birth_date?: string;
  age?: number;
  height?: number;
  weight?: number;
  position?: string;
  shirt_number?: number;
  preferred_foot?: string;
  market_value?: number;
  created_at: string;
  updated_at: string;
  team_name?: string;
  team_logo?: string;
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
  updated_at: string;
  team_name?: string;
  team_logo?: string;
  team_code?: string;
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
  updated_at: string;
  player_name?: string;
  player_photo?: string;
  player_position?: string;
  team_name?: string;
  team_logo?: string;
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
  player_name?: string;
}

export interface Lineup {
  id: number;
  match_id: number;
  team_id: number;
  formation?: string;
  coach_id?: number;
  team_name?: string;
  coach_name?: string;
  players?: LineupPlayer[];
}

// ============================================
// Funções da API
// ============================================

/** Erro da API com o status HTTP e a mensagem em português vinda do servidor. */
export class ApiError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

/**
 * Lê o corpo de erro no formato padrão do backend:
 * { error: { message, statusCode } }
 */
async function parseErrorResponse(response: Response): Promise<ApiError> {
  let message = `Erro ${response.status}: ${response.statusText || 'falha na requisição'}`;
  try {
    const body = await response.json();
    const apiMessage = body?.error?.message;
    if (typeof apiMessage === 'string' && apiMessage.length > 0) {
      message = apiMessage;
    }
  } catch {
    // Corpo vazio ou não-JSON: mantém a mensagem genérica
  }
  return new ApiError(message, response.status);
}

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return response.json();
}

// Partidas
export async function getMatchesByDate(date: string): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>(`/api/matches?date=${date}`);
}

export async function getLiveMatches(): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>('/api/matches/live');
}

export async function getFinishedMatches(date: string): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>(`/api/matches/finished?date=${date}`);
}

export async function getUpcomingMatches(date: string): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>(`/api/matches/upcoming?date=${date}`);
}

export async function getMatchById(id: number): Promise<{ match: Match }> {
  return fetchAPI<{ match: Match }>(`/api/matches/${id}`);
}

export async function getMatchDetails(id: number): Promise<{
  match: Match;
  events: MatchEvent[];
  statistics: MatchStatistics[];
  lineups: Lineup[];
  shots: any[];
}> {
  return fetchAPI(`/api/matches/${id}/details`);
}

export async function getMatchEvents(id: number): Promise<{ events: MatchEvent[] }> {
  return fetchAPI<{ events: MatchEvent[] }>(`/api/matches/${id}/events`);
}

export async function getMatchStatistics(id: number): Promise<{ statistics: MatchStatistics[] }> {
  return fetchAPI<{ statistics: MatchStatistics[] }>(`/api/matches/${id}/statistics`);
}

export async function getMatchLineups(id: number): Promise<{ lineups: any[] }> {
  return fetchAPI<{ lineups: any[] }>(`/api/matches/${id}/lineups`);
}

export async function getMatchShots(id: number): Promise<{ shots: any[] }> {
  return fetchAPI<{ shots: any[] }>(`/api/matches/${id}/shots`);
}

export async function getMatchesByTeam(id: number): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>(`/api/matches/team/${id}`);
}

export async function getMatchesByLeague(id: number, season?: number): Promise<{ matches: Match[] }> {
  const seasonParam = season ? `?season=${season}` : '';
  return fetchAPI<{ matches: Match[] }>(`/api/matches/league/${id}${seasonParam}`);
}

// Campeonatos
export async function getLeagues(): Promise<{ leagues: League[] }> {
  return fetchAPI<{ leagues: League[] }>('/api/leagues');
}

export async function getLeagueById(id: number): Promise<{ league: League }> {
  return fetchAPI<{ league: League }>(`/api/leagues/${id}`);
}

export interface StandingsMeta {
  status?: 'ok' | 'stale' | 'empty' | 'not_started' | 'plan_unavailable' | 'error';
  season?: number;
  seasonId?: number;
  updated_at?: string;
  source?: 'api' | 'db';
  message?: string;
  format?: 'table' | 'knockout' | 'mixed';
}

export async function getLeagueStandings(id: number, season?: number): Promise<{ standings: Standing[]; meta?: StandingsMeta }> {
  const seasonParam = season ? `?season=${season}` : '';
  return fetchAPI<{ standings: Standing[]; meta?: StandingsMeta }>(`/api/leagues/${id}/standings${seasonParam}`);
}

export async function getLeagueTopScorers(id: number, season?: number): Promise<{ topScorers: TopScorer[] }> {
  const seasonParam = season ? `?season=${season}` : '';
  return fetchAPI<{ topScorers: TopScorer[] }>(`/api/leagues/${id}/topscorers${seasonParam}`);
}

// Times
export async function getTeams(): Promise<{ teams: Team[] }> {
  return fetchAPI<{ teams: Team[] }>('/api/teams');
}

export async function getTeamById(id: number): Promise<{ team: Team }> {
  return fetchAPI<{ team: Team }>(`/api/teams/${id}`);
}

export async function getTeamDetails(id: number): Promise<{ team: Team; matches: Match[]; players: Player[] }> {
  return fetchAPI(`/api/teams/${id}/details`);
}

export async function getTeamMatches(id: number): Promise<{ matches: Match[] }> {
  return fetchAPI<{ matches: Match[] }>(`/api/teams/${id}/matches`);
}

export async function getTeamPlayers(id: number): Promise<{ players: Player[] }> {
  return fetchAPI<{ players: Player[] }>(`/api/teams/${id}/players`);
}

// Jogadores
export async function getPlayerById(id: number): Promise<{ player: Player }> {
  return fetchAPI<{ player: Player }>(`/api/players/${id}`);
}

// ============================================
// Provedor de dados esportivos (proxy do backend)
// Modelos normalizados — o front nunca depende
// do formato da API externa.
// ============================================

export type StatusJogo =
  | 'AO_VIVO'
  | 'INTERVALO'
  | 'FINALIZADO'
  | 'AGENDADO'
  | 'ADIADO'
  | 'CANCELADO'
  | 'SUSPENSO'
  | 'OUTRO'

export interface TimeNormalizado {
  id: number
  nome: string
  sigla?: string
  logo?: string
}

export interface JogoNormalizado {
  id: number
  campeonatoId: number
  campeonatoNome?: string
  campeonatoLogo?: string
  data: string
  status: StatusJogo
  minuto?: number
  minutoExtra?: number
  placarCasa: number | null
  placarFora: number | null
  casa: TimeNormalizado
  fora: TimeNormalizado
  estadio?: string
  cidade?: string
  rodada?: string
  temporada?: number
}

export type TipoEvento =
  | 'GOL'
  | 'PENALTI'
  | 'CARTAO_AMARELO'
  | 'CARTAO_VERMELHO'
  | 'SUBSTITUICAO'
  | 'GOL_CONTRA'
  | 'VAR'
  | 'OUTRO'

export interface EventoNormalizado {
  id: number
  tipo: TipoEvento
  minuto: number
  minutoExtra?: number
  timeId: number
  timeNome?: string
  timeLogo?: string
  jogador?: string
  jogadorId?: number
  assistente?: string
  detalhe?: string
}

export interface EstatisticaNormalizada {
  nome: string
  chave: string
  casa: number | string | null
  fora: number | string | null
}

export interface JogadorEscalacao {
  numero?: number
  nome: string
  posicao?: string
  posicaoGrid?: { linha: number; coluna: number }
}

export interface EscalacaoNormalizada {
  timeId: number
  timeNome?: string
  timeLogo?: string
  formacao?: string
  tecnico?: string
  titulares: JogadorEscalacao[]
  reservas: JogadorEscalacao[]
}

export interface TimeClassificacao {
  posicao: number
  time: TimeNormalizado
  jogos: number
  vitorias: number
  empates: number
  derrotas: number
  golsPro: number
  golsContra: number
  saldoGols: number
  pontos: number
  aproveitamento?: number
}

export interface ClassificacaoNormalizada {
  campeonatoId: number
  campeonatoNome?: string
  temporada?: number
  grupo?: string
  times: TimeClassificacao[]
}

type RespostaProvedor<T> = { stale: boolean } & T

// Jogos ao vivo (via provider)
export async function getJogosAoVivo(): Promise<RespostaProvedor<{ jogos: JogoNormalizado[] }>> {
  return fetchAPI('/api/jogos/ao-vivo')
}

export async function getJogosPorDataProvider(data?: string): Promise<RespostaProvedor<{ jogos: JogoNormalizado[]; data: string }>> {
  const param = data ? `?data=${data}` : ''
  return fetchAPI(`/api/jogos/por-data${param}`)
}

export async function getJogoCompleto(id: number): Promise<RespostaProvedor<{
  jogo: JogoNormalizado
  eventos: EventoNormalizado[]
  estatisticas: EstatisticaNormalizada[]
  escalacoes: EscalacaoNormalizada[]
}>> {
  return fetchAPI(`/api/jogos/${id}/completo`)
}

export async function getEventosJogo(id: number): Promise<RespostaProvedor<{ eventos: EventoNormalizado[] }>> {
  return fetchAPI(`/api/jogos/${id}/eventos`)
}

export async function getEstatisticasJogo(id: number): Promise<RespostaProvedor<{ estatisticas: EstatisticaNormalizada[] }>> {
  return fetchAPI(`/api/jogos/${id}/estatisticas`)
}

export async function getEscalacoesJogo(id: number): Promise<RespostaProvedor<{ escalacoes: EscalacaoNormalizada[] }>> {
  return fetchAPI(`/api/jogos/${id}/escalacoes`)
}

export async function getClassificacaoProvider(
  campeonatoId: number,
  temporada?: number
): Promise<RespostaProvedor<{ classificacoes: ClassificacaoNormalizada[] }>> {
  const param = temporada ? `?temporada=${temporada}` : ''
  return fetchAPI(`/api/classificacao/${campeonatoId}${param}`)
}

// Busca
export async function search(query: string, type: 'all' | 'team' | 'player' | 'league' = 'all', limit: number = 10): Promise<{
  query: string;
  teams: Team[];
  players: Player[];
  leagues: League[];
}> {
  return fetchAPI(`/api/search?q=${encodeURIComponent(query)}&type=${type}&limit=${limit}`);
}
