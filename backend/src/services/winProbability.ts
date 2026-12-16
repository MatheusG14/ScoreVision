// ============================================
// ScoreVision - Calculadora de Probabilidade de Vitória
// ============================================
// Modelo simplificado de probabilidade de vitória ao vivo

import pino from 'pino';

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

// Calcular probabilidade de vitória inicial (antes do jogo)
export function calculateInitialWinProbability(
  homeStrength: number,
  awayStrength: number,
  homeAdvantage: number = 0.05
): {
  homeWin: number;
  draw: number;
  awayWin: number;
} {
  try {
    const validHomeStrength = Math.max(0, homeStrength || 0);
    const validAwayStrength = Math.max(0, awayStrength || 0);
    const totalStrength = validHomeStrength + validAwayStrength;

    if (totalStrength <= 0) {
      return {
        homeWin: 0.45,
        draw: 0.30,
        awayWin: 0.25,
      };
    }

    const normalizedHomeStrength = validHomeStrength / totalStrength;
    const normalizedAwayStrength = validAwayStrength / totalStrength;

    // Adicionar vantagem do time da casa com clamping seguro
    const homeWin = Math.max(0.05, Math.min(0.90, normalizedHomeStrength + homeAdvantage));
    const awayWin = Math.max(0.05, Math.min(0.90, normalizedAwayStrength - homeAdvantage));
    const draw = Math.max(0.05, 1 - homeWin - awayWin);

    // Ajustar para garantir que a soma seja exatamente 1 e evitar divisão por zero
    const total = homeWin + draw + awayWin;
    if (total <= 0) {
      return { homeWin: 0.45, draw: 0.30, awayWin: 0.25 };
    }

    const finalHomeWin = homeWin / total;
    const finalDraw = draw / total;
    const finalAwayWin = awayWin / total;

    return {
      homeWin: Math.round(finalHomeWin * 100) / 100,
      draw: Math.round(finalDraw * 100) / 100,
      awayWin: Math.round(finalAwayWin * 100) / 100,
    };
  } catch (error) {
    logger.error(error, 'Erro ao calcular probabilidade inicial');
    return {
      homeWin: 0.45,
      draw: 0.30,
      awayWin: 0.25,
    };
  }
}

// Calcular probabilidade de vitória ao vivo
export function calculateLiveWinProbability(
  homeScore: number = 0,
  awayScore: number = 0,
  homeXG: number = 0,
  awayXG: number = 0,
  minute: number = 0,
  initialHomeWin: number = 0.45,
  initialDraw: number = 0.30,
  initialAwayWin: number = 0.25
): {
  homeWin: number;
  draw: number;
  awayWin: number;
} {
  try {
    // Fator de tempo (0 a 1)
    const safeMinute = Math.max(0, Math.min(120, minute || 0));
    const timeFactor = Math.min(1, safeMinute / 90);

    // Diferença de placar e xG
    const scoreDiff = (homeScore || 0) - (awayScore || 0);
    const xgDiff = (homeXG || 0) - (awayXG || 0);

    // Ajuste baseado no placar
    const scoreAdjustment = scoreDiff * 0.20 * (0.5 + 0.5 * timeFactor);

    // Ajuste baseado no xG (desempenho)
    const xgAdjustment = xgDiff * 0.05 * (1 - timeFactor * 0.5);

    // Aplicar ajustes às probabilidades iniciais
    let homeWin = (initialHomeWin || 0.45) + scoreAdjustment + xgAdjustment;
    let awayWin = (initialAwayWin || 0.25) - scoreAdjustment - xgAdjustment;
    let draw = (initialDraw || 0.30) - Math.abs(scoreAdjustment) * 0.5;

    // Limitar valores entre 0.01 e 0.98 para estabilidade
    homeWin = Math.max(0.01, homeWin);
    awayWin = Math.max(0.01, awayWin);
    draw = Math.max(0.01, draw);

    // Normalizar para somar 1 e prevenir divisão por zero
    const total = homeWin + draw + awayWin;
    if (total <= 0) {
      return { homeWin: 0.34, draw: 0.33, awayWin: 0.33 };
    }

    const finalHomeWin = homeWin / total;
    const finalDraw = draw / total;
    const finalAwayWin = awayWin / total;

    return {
      homeWin: Math.round(finalHomeWin * 100) / 100,
      draw: Math.round(finalDraw * 100) / 100,
      awayWin: Math.round(finalAwayWin * 100) / 100,
    };
  } catch (error) {
    logger.error(error, 'Erro ao calcular probabilidade ao vivo');
    return {
      homeWin: initialHomeWin || 0.45,
      draw: initialDraw || 0.30,
      awayWin: initialAwayWin || 0.25,
    };
  }
}

// Calcular impacto de um gol na probabilidade
export function calculateGoalImpact(
  scoringTeam: 'home' | 'away',
  minute: number,
  currentHomeWin: number = 0.45,
  currentDraw: number = 0.30,
  currentAwayWin: number = 0.25
): {
  homeWin: number;
  draw: number;
  awayWin: number;
  impact: number;
} {
  try {
    const safeMinute = Math.max(0, Math.min(120, minute || 0));
    // Conforme o jogo avança, um gol tem impacto relativo maior no resultado
    const timeFactor = 0.5 + (safeMinute / 90) * 0.5;
    const impact = 0.15 * timeFactor;

    let homeWin = currentHomeWin;
    let awayWin = currentAwayWin;
    let draw = currentDraw;

    if (scoringTeam === 'home') {
      homeWin += impact;
      awayWin -= impact * 0.7;
      draw -= impact * 0.3;
    } else {
      awayWin += impact;
      homeWin -= impact * 0.7;
      draw -= impact * 0.3;
    }

    // Limitar valores
    homeWin = Math.max(0.01, homeWin);
    awayWin = Math.max(0.01, awayWin);
    draw = Math.max(0.01, draw);

    // Normalizar
    const total = homeWin + draw + awayWin;
    if (total <= 0) {
      return { homeWin: 0.34, draw: 0.33, awayWin: 0.33, impact: 0 };
    }

    const finalHomeWin = homeWin / total;
    const finalDraw = draw / total;
    const finalAwayWin = awayWin / total;

    return {
      homeWin: Math.round(finalHomeWin * 100) / 100,
      draw: Math.round(finalDraw * 100) / 100,
      awayWin: Math.round(finalAwayWin * 100) / 100,
      impact: Math.round(impact * 100),
    };
  } catch (error) {
    logger.error(error, 'Erro ao calcular impacto do gol');
    return {
      homeWin: currentHomeWin,
      draw: currentDraw,
      awayWin: currentAwayWin,
      impact: 0,
    };
  }
}

// Calcular força de um time baseado na classificação
export function calculateTeamStrength(
  position: number,
  points: number,
  totalTeams: number = 20,
  maxPoints: number = 100
): number {
  try {
    if (totalTeams <= 1) return 0.5;
    const positionScore = (totalTeams - position) / (totalTeams - 1);
    const pointsScore = Math.min(1, Math.max(0, points / (maxPoints || 100)));
    const strength = positionScore * 0.6 + pointsScore * 0.4;
    return Math.round(Math.max(0, Math.min(1, strength)) * 100) / 100;
  } catch {
    return 0.5;
  }
}
