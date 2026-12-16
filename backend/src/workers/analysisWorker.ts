// ============================================
// ScoreVision - Worker de Análise
// ============================================
// Processa análises assíncronas (xG, momentum, insights) via filas BullMQ

import pino from 'pino';
import { Queue, Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import { getMatchById } from '../db/models/matches';
import { getMatchStatistics } from '../db/models/statistics';
import { getShots } from '../db/models/insights';
import { getMatchEvents } from '../db/models/events';
import { getTeamById } from '../db/models/teams';
import { getPlayerById } from '../db/models/players';
import {
  calculateShotXG,
  calculateMatchXG,
  estimateXGFromStats,
} from '../services/xgCalculator';
import {
  calculateMomentumWindow,
  generatePressureAlert,
} from '../services/momentum';
import {
  calculateLiveWinProbability,
} from '../services/winProbability';
import { generateCommentary } from '../services/aiCommentary';
import {
  createMomentumWindow,
  createInsight,
  deleteMomentumWindows,
} from '../db/models/insights';
import { updateMatch } from '../db/models/matches';
import { emitToMatch, SocketEventType } from '../socket';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss Z',
      ignore: 'pid,hostname',
    },
  } : undefined,
});

// Configuração Redis
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
};

const connection = new Redis(redisConfig);

// Filas
const analysisQueue = new Queue('match-analysis', { connection });

// Tipos de jobs
enum JobType {
  CALCULATE_XG = 'calculate_xg',
  CALCULATE_MOMENTUM = 'calculate_momentum',
  CALCULATE_WIN_PROBABILITY = 'calculate_win_probability',
  GENERATE_INSIGHT = 'generate_insight',
  GENERATE_COMMENTARY = 'generate_commentary',
}

// ============================================
// Processadores de Jobs
// ============================================

// Calcular xG de uma partida (com fallback para estatísticas)
async function calculateMatchXGJob(job: Job<{ matchId: number }>): Promise<void> {
  const { matchId } = job.data;

  try {
    logger.info({ matchId }, 'Calculando xG da partida...');

    const match = await getMatchById(matchId);
    if (!match) {
      logger.warn({ matchId }, 'Partida não encontrada');
      return;
    }

    const shots = await getShots(matchId);
    let homeXG = 0;
    let awayXG = 0;

    if (shots && shots.length > 0) {
      // Calcular xG de cada chute com coordenadas
      for (const shot of shots) {
        if (!shot.xg || shot.xg === 0) {
          const calculatedXG = calculateShotXG(
            shot.x,
            shot.y,
            shot.situation,
            shot.body_part,
            shot.technique
          );
          logger.debug({ shotId: shot.id, xg: calculatedXG }, 'xG calculado para chute');
        }
      }

      const matchXG = calculateMatchXG(shots);
      homeXG = matchXG.homeXG;
      awayXG = matchXG.awayXG;
    } else {
      // Fallback quando não há coordenadas de chutes: estimar a partir das estatísticas
      const statistics = await getMatchStatistics(matchId);
      const homeStats = statistics.find((s) => s.team_id === match.home_team_id);
      const awayStats = statistics.find((s) => s.team_id === match.away_team_id);

      const estimatedHome = estimateXGFromStats(homeStats || {});
      const estimatedAway = estimateXGFromStats(awayStats || {});

      homeXG = estimatedHome.xg;
      awayXG = estimatedAway.xg;
    }

    // Atualizar partida com xG acumulado
    await updateMatch(matchId, {
      xg_home: homeXG,
      xg_away: awayXG,
    });

    logger.info({ matchId, homeXG, awayXG }, 'xG calculado e atualizado com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao calcular xG');
    throw error;
  }
}

// Calcular momentum de uma partida
async function calculateMomentumJob(job: Job<{ matchId: number }>): Promise<void> {
  const { matchId } = job.data;

  try {
    logger.info({ matchId }, 'Calculando momentum da partida...');

    const match = await getMatchById(matchId);
    if (!match) {
      logger.warn({ matchId }, 'Partida não encontrada');
      return;
    }

    const statistics = await getMatchStatistics(matchId);
    if (statistics.length < 2) {
      logger.warn({ matchId }, 'Estatísticas insuficientes para cálculo de momentum');
      return;
    }

    const homeStats = statistics.find((s) => s.team_id === match.home_team_id);
    const awayStats = statistics.find((s) => s.team_id === match.away_team_id);

    if (!homeStats || !awayStats) {
      logger.warn({ matchId }, 'Estatísticas dos times não encontradas');
      return;
    }

    // Calcular momentum atual
    const momentum = calculateMomentumWindow(homeStats, awayStats);

    // Deletar janelas antigas
    await deleteMomentumWindows(matchId);

    // Criar nova janela de momentum
    const minute = match.minute || 0;
    await createMomentumWindow({
      match_id: matchId,
      start_minute: Math.max(0, minute - 5),
      end_minute: minute,
      momentum_home: momentum.momentumHome,
      momentum_away: momentum.momentumAway,
      shots_home: homeStats.shots_total,
      shots_away: awayStats.shots_total,
      corners_home: homeStats.corners,
      corners_away: awayStats.corners,
      possession_home: homeStats.possession,
      possession_away: awayStats.possession,
      dangerous_attacks_home: homeStats.dribbles_success,
      dangerous_attacks_away: awayStats.dribbles_success,
    });

    // Gerar alerta de pressão
    const pressureAlert = generatePressureAlert(
      momentum.momentumHome,
      momentum.momentumAway,
      minute
    );

    if (pressureAlert.alert && pressureAlert.message) {
      const insight = await createInsight({
        match_id: matchId,
        type: 'pressure_alert',
        title: 'Alerta de Pressão',
        description: pressureAlert.message,
        minute,
      });

      emitToMatch(matchId, SocketEventType.INSIGHT_UPDATE, {
        match_id: matchId,
        insight,
      });
    }

    logger.info({ matchId, momentum }, 'Momentum calculado com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao calcular momentum');
    throw error;
  }
}

// Calcular probabilidade de vitória
async function calculateWinProbabilityJob(job: Job<{ matchId: number }>): Promise<void> {
  const { matchId } = job.data;

  try {
    logger.info({ matchId }, 'Calculando probabilidade de vitória...');

    const match = await getMatchById(matchId);
    if (!match) {
      logger.warn({ matchId }, 'Partida não encontrada');
      return;
    }

    // Calcular probabilidade ao vivo com fallback seguro
    const { homeWin, draw, awayWin } = calculateLiveWinProbability(
      match.home_score,
      match.away_score,
      Number(match.xg_home) || 0,
      Number(match.xg_away) || 0,
      match.minute || 0,
      Number(match.win_probability_home) || 0.45,
      Number(match.win_probability_draw) || 0.30,
      Number(match.win_probability_away) || 0.25
    );

    // Atualizar partida
    await updateMatch(matchId, {
      win_probability_home: homeWin,
      win_probability_draw: draw,
      win_probability_away: awayWin,
    });

    // Emitir evento WebSocket
    emitToMatch(matchId, SocketEventType.WIN_PROBABILITY_UPDATE, {
      match_id: matchId,
      win_probability_home: homeWin,
      win_probability_draw: draw,
      win_probability_away: awayWin,
    });

    logger.info({ matchId, homeWin, draw, awayWin }, 'Probabilidade calculada com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao calcular probabilidade de vitória');
    throw error;
  }
}

// Gerar insight
async function generateInsightJob(job: Job<{
  matchId: number;
  type: string;
  data?: any;
}>): Promise<void> {
  const { matchId, type, data } = job.data;

  try {
    logger.info({ matchId, type }, 'Gerando insight...');

    const match = await getMatchById(matchId);
    if (!match) {
      logger.warn({ matchId }, 'Partida não encontrada');
      return;
    }

    const insightData: any = {
      match_id: matchId,
      type,
      minute: match.minute,
    };

    switch (type) {
      case 'goal':
        insightData.title = 'Gol Marcado';
        insightData.description = `${data?.player || 'Jogador'} marca para ${data?.team || 'Time'}`;
        insightData.impact_home = data?.isHome ? 10 : -10;
        insightData.impact_away = data?.isHome ? -10 : 10;
        break;

      case 'red_card':
        insightData.title = 'Cartão Vermelho';
        insightData.description = `${data?.player || 'Jogador'} expulso`;
        insightData.impact_home = data?.isHome ? -15 : 15;
        insightData.impact_away = data?.isHome ? 15 : -15;
        break;

      case 'big_chance':
        insightData.title = 'Grande Chance';
        insightData.description = `Grande chance de gol para ${data?.team || 'Time'}`;
        insightData.xg = data?.xg;
        break;

      default:
        insightData.title = 'Evento';
        insightData.description = data?.description || 'Evento detectado';
    }

    const insight = await createInsight(insightData);

    emitToMatch(matchId, SocketEventType.INSIGHT_UPDATE, {
      match_id: matchId,
      insight,
    });

    logger.info({ matchId, type }, 'Insight gerado com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao gerar insight');
    throw error;
  }
}

// Gerar comentário com IA
async function generateCommentaryJob(job: Job<{
  matchId: number;
  eventId?: number;
}>): Promise<void> {
  const { matchId, eventId } = job.data;

  try {
    logger.info({ matchId, eventId }, 'Gerando comentário...');

    const match = await getMatchById(matchId);
    if (!match) {
      logger.warn({ matchId }, 'Partida não encontrada');
      return;
    }

    const homeTeam = await getTeamById(match.home_team_id);
    const awayTeam = await getTeamById(match.away_team_id);

    let eventData: any = {};

    if (eventId) {
      const events = await getMatchEvents(matchId);
      const event = events.find((e) => e.id === eventId);
      if (event) {
        let playerName = undefined;
        if (event.player_id) {
          const player = await getPlayerById(event.player_id);
          playerName = player?.name;
        }

        const team = event.team_id === match.home_team_id ? homeTeam : awayTeam;

        eventData = {
          type: event.type,
          detail: event.detail,
          player: playerName,
          team: team?.name,
        };
      }
    }

    const commentary = await generateCommentary(
      {
        homeTeam: homeTeam?.name || `Time Casa (${match.home_team_id})`,
        awayTeam: awayTeam?.name || `Time Visitante (${match.away_team_id})`,
        homeScore: match.home_score,
        awayScore: match.away_score,
        minute: match.minute || 0,
      },
      eventData,
      eventId
    );

    logger.info({ matchId, eventId, commentary }, 'Comentário gerado com sucesso');
  } catch (error) {
    logger.error(error, 'Erro ao gerar comentário');
    throw error;
  }
}

// ============================================
// Worker
// ============================================

const worker = new Worker(
  'match-analysis',
  async (job: Job) => {
    switch (job.name) {
      case JobType.CALCULATE_XG:
        await calculateMatchXGJob(job);
        break;
      case JobType.CALCULATE_MOMENTUM:
        await calculateMomentumJob(job);
        break;
      case JobType.CALCULATE_WIN_PROBABILITY:
        await calculateWinProbabilityJob(job);
        break;
      case JobType.GENERATE_INSIGHT:
        await generateInsightJob(job);
        break;
      case JobType.GENERATE_COMMENTARY:
        await generateCommentaryJob(job);
        break;
      default:
        logger.warn({ jobName: job.name }, 'Tipo de job desconhecido');
    }
  },
  {
    connection,
    concurrency: 5,
  }
);

worker.on('completed', (job) => {
  logger.info({ jobId: job.id, jobName: job.name }, 'Job completado');
});

worker.on('failed', (job, err) => {
  logger.error({ jobId: job?.id, jobName: job?.name, error: err }, 'Job falhou');
});

// ============================================
// Funções para adicionar jobs à fila
// ============================================

export async function addXGCalculationJob(matchId: number): Promise<void> {
  await analysisQueue.add(JobType.CALCULATE_XG, { matchId });
  logger.info({ matchId }, 'Job de cálculo de xG adicionado');
}

export async function addMomentumCalculationJob(matchId: number): Promise<void> {
  await analysisQueue.add(JobType.CALCULATE_MOMENTUM, { matchId });
  logger.info({ matchId }, 'Job de cálculo de momentum adicionado');
}

export async function addWinProbabilityJob(matchId: number): Promise<void> {
  await analysisQueue.add(JobType.CALCULATE_WIN_PROBABILITY, { matchId });
  logger.info({ matchId }, 'Job de cálculo de probabilidade adicionado');
}

export async function addInsightJob(
  matchId: number,
  type: string,
  data?: any
): Promise<void> {
  await analysisQueue.add(JobType.GENERATE_INSIGHT, { matchId, type, data });
  logger.info({ matchId, type }, 'Job de insight adicionado');
}

export async function addCommentaryJob(matchId: number, eventId?: number): Promise<void> {
  await analysisQueue.add(JobType.GENERATE_COMMENTARY, { matchId, eventId });
  logger.info({ matchId, eventId }, 'Job de comentário adicionado');
}

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Encerrando worker de análise...');
  await worker.close();
  await connection.quit();
  logger.info('Worker de análise encerrado');
  process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

logger.info('Worker de análise iniciado');
