// ============================================
// ScoreVision - Camada de Provedores de Dados Esportivos
// Modelos normalizados independentes da fonte
// ============================================

/** Status normalizado de uma partida */
export type StatusJogo =
  | 'AO_VIVO'
  | 'INTERVALO'
  | 'FINALIZADO'
  | 'AGENDADO'
  | 'ADIADO'
  | 'CANCELADO'
  | 'SUSPENSO'
  | 'OUTRO';

export interface TimeNormalizado {
  /** ID do time na API de origem */
  id: number;
  nome: string;
  /** Sigla/código curto (ex.: FLA), quando disponível */
  sigla?: string;
  logo?: string;
}

export interface JogoNormalizado {
  /** ID da partida na API de origem */
  id: number;
  campeonatoId: number;
  campeonatoNome?: string;
  campeonatoLogo?: string;
  /** Data/hora ISO 8601 */
  data: string;
  status: StatusJogo;
  /** Minuto atual (apenas em jogos ao vivo) */
  minuto?: number;
  minutoExtra?: number;
  placarCasa: number | null;
  placarFora: number | null;
  casa: TimeNormalizado;
  fora: TimeNormalizado;
  estadio?: string;
  cidade?: string;
  rodada?: string;
  temporada?: number;
}

export type TipoEvento =
  | 'GOL'
  | 'PENALTI'
  | 'CARTAO_AMARELO'
  | 'CARTAO_VERMELHO'
  | 'SUBSTITUICAO'
  | 'GOL_CONTRA'
  | 'VAR'
  | 'OUTRO';

export interface EventoNormalizado {
  id: number;
  tipo: TipoEvento;
  minuto: number;
  minutoExtra?: number;
  timeId: number;
  timeNome?: string;
  timeLogo?: string;
  jogador?: string;
  jogadorId?: number;
  assistente?: string;
  detalhe?: string;
}

export interface EstatisticaNormalizada {
  /** Nome legível em PT-BR (ex.: "Posse de bola") */
  nome: string;
  /** Chave estável para o front (ex.: "posse") */
  chave: string;
  casa: number | string | null;
  fora: number | string | null;
}

export interface JogadorEscalacao {
  numero?: number;
  nome: string;
  posicao?: string;
  posicaoGrid?: { linha: number; coluna: number };
}

export interface EscalacaoNormalizada {
  timeId: number;
  timeNome?: string;
  timeLogo?: string;
  formacao?: string;
  tecnico?: string;
  titulares: JogadorEscalacao[];
  reservas: JogadorEscalacao[];
}

export interface TimeClassificacao {
  posicao: number;
  time: TimeNormalizado;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldoGols: number;
  pontos: number;
  aproveitamento?: number;
}

export interface ClassificacaoNormalizada {
  campeonatoId: number;
  campeonatoNome?: string;
  temporada?: number;
  grupo?: string;
  times: TimeClassificacao[];
}

/**
 * Resultado de uma chamada ao provedor.
 * `stale = true` indica que os dados vieram do cache de backup
 * após falha da API externa (front deve exibir aviso).
 */
export interface ResultadoProvedor<T> {
  dados: T | null;
  stale: boolean;
  erro?: string;
}

/**
 * Interface intercambiável de provedor de dados esportivos.
 * O front-end nunca depende do formato da fonte: tudo passa
 * pelo normalizador antes de chegar às rotas.
 */
export interface SportsProvider {
  getJogosAoVivo(): Promise<ResultadoProvedor<JogoNormalizado[]>>;
  getJogosPorData(data: string): Promise<ResultadoProvedor<JogoNormalizado[]>>;
  getDetalhesJogo(id: number): Promise<ResultadoProvedor<JogoNormalizado>>;
  getEventos(id: number): Promise<ResultadoProvedor<EventoNormalizado[]>>;
  getEstatisticas(id: number): Promise<ResultadoProvedor<EstatisticaNormalizada[]>>;
  getEscalacoes(id: number): Promise<ResultadoProvedor<EscalacaoNormalizada[]>>;
  getClassificacao(
    campeonatoId: number,
    temporada?: number
  ): Promise<ResultadoProvedor<ClassificacaoNormalizada[]>>;
}
