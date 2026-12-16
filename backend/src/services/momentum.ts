// ============================================
// ScoreVision - Calculadora de Momentum
// ============================================
// Calcula o índice de pressão/momentum por janelas de tempo

import pino from 'pino';
import { MatchStatistics } from '../types';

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

// Janela de tempo padrão em minutos
const DEFAULT_WINDOW_SIZE = 5;

// Calcular momentum de uma janela de tempo
export function calculateMomentumWindow(
  homeStats: Partial<MatchStatistics>,
  awayStats: Partial<MatchStatistics>,
  _windowSize: number = DEFAULT_WINDOW_SIZE
): {
  momentumHome: number;
  momentumAway: number;
  dominantTeam: 'home' | 'away' | 'neutral';
} {
  try {
    // Fatores para cálculo de momentum
    const factors = {
      shots: 0.3,
      shotsOnGoal: 0.25,
      corners: 0.2,
      possession: 0.15,
      dangerousAttacks: 0.1,
    };

    // Calcular pontuação do time da casa
    const homeScore =
      (homeStats.shots_total || 0) * factors.shots +
      (homeStats.shots_on_goal || 0) * factors.shotsOnGoal +
      (homeStats.corners || 0) * factors.corners +
      (homeStats.possession || 0) * factors.possession * 0.01 +
      (homeStats.dribbles_success || 0) * factors.dangerousAttacks;

    // Calcular pontuação do time visitante
    const awayScore =
      (awayStats.shots_total || 0) * factors.shots +
      (awayStats.shots_on_goal || 0) * factors.shotsOnGoal +
      (awayStats.corners || 0) * factors.corners +
      (awayStats.possession || 0) * factors.possession * 0.01 +
      (awayStats.dribbles_success || 0) * factors.dangerousAttacks;

    // Normalizar momentum entre 0 e 100
    const totalScore = homeScore + awayScore;
    let momentumHome = 0;
    let momentumAway = 0;

    if (totalScore > 0) {
      momentumHome = (homeScore / totalScore) * 100;
      momentumAway = (awayScore / totalScore) * 100;
    } else {
      momentumHome = 50;
      momentumAway = 50;
    }

    // Determinar time dominante
    let dominantTeam: 'home' | 'away' | 'neutral' = 'neutral';
    const diff = Math.abs(momentumHome - momentumAway);

    if (diff > 20) {
      dominantTeam = momentumHome > momentumAway ? 'home' : 'away';
    }

    return {
      momentumHome: Math.round(momentumHome * 100) / 100,
      momentumAway: Math.round(momentumAway * 100) / 100,
      dominantTeam,
    };
  } catch (error) {
    logger.error(error, 'Erro ao calcular momentum');
    return {
      momentumHome: 50,
      momentumAway: 50,
      dominantTeam: 'neutral',
    };
  }
}

// Calcular momentum acumulado ao longo da partida
export function calculateMatchMomentum(
  windows: Array<{
    startMinute: number;
    endMinute: number;
    homeStats: Partial<MatchStatistics>;
    awayStats: Partial<MatchStatistics>;
  }>
): Array<{
  minute: number;
  momentumHome: number;
  momentumAway: number;
  dominantTeam: 'home' | 'away' | 'neutral';
}> {
  const momentumData: Array<{
    minute: number;
    momentumHome: number;
    momentumAway: number;
    dominantTeam: 'home' | 'away' | 'neutral';
  }> = [];

  for (const window of windows) {
    const momentum = calculateMomentumWindow(window.homeStats, window.awayStats);
    momentumData.push({
      minute: window.endMinute,
      ...momentum,
    });
  }

  return momentumData;
}

// Detectar mudança de momentum
export function detectMomentumShift(
  previousMomentum: { momentumHome: number; momentumAway: number },
  currentMomentum: { momentumHome: number; momentumAway: number },
  threshold: number = 15
): {
  shift: boolean;
  direction: 'home' | 'away' | 'neutral';
  magnitude: number;
} {
  const previousDiff = previousMomentum.momentumHome - previousMomentum.momentumAway;
  const currentDiff = currentMomentum.momentumHome - currentMomentum.momentumAway;
  const diffChange = currentDiff - previousDiff;

  const shift = Math.abs(diffChange) >= threshold;
  const direction = diffChange > 0 ? 'home' : diffChange < 0 ? 'away' : 'neutral';
  const magnitude = Math.abs(diffChange);

  return {
    shift,
    direction,
    magnitude: Math.round(magnitude * 100) / 100,
  };
}

// Classificar nível de pressão
export function classifyPressureLevel(momentum: number): 'low' | 'medium' | 'high' | 'extreme' {
  if (momentum >= 75) return 'extreme';
  if (momentum >= 60) return 'high';
  if (momentum >= 45) return 'medium';
  return 'low';
}

// Gerar alerta de pressão
export function generatePressureAlert(
  momentumHome: number,
  momentumAway: number,
  minute: number
): {
  alert: boolean;
  message?: string;
  type?: 'home' | 'away';
} {
  const dominantMomentum = Math.max(momentumHome, momentumAway);
  const dominantTeam = momentumHome > momentumAway ? 'home' : 'away';

  if (dominantMomentum >= 70) {
    return {
      alert: true,
      message: `${dominantTeam === 'home' ? 'Time da casa' : 'Time visitante'} pressionando muito no minuto ${minute}`,
      type: dominantTeam,
    };
  }

  if (dominantMomentum >= 60) {
    return {
      alert: true,
      message: `${dominantTeam === 'home' ? 'Time da casa' : 'Time visitante'} com boa pressão no minuto ${minute}`,
      type: dominantTeam,
    };
  }

  return {
    alert: false,
  };
}
