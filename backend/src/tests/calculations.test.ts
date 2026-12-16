import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  calculateShotXG,
  estimateXGFromStats,
  calculateMatchXG,
} from '../services/xgCalculator';
import {
  calculateInitialWinProbability,
  calculateLiveWinProbability,
} from '../services/winProbability';
import {
  calculateMomentumWindow,
} from '../services/momentum';

describe('Testes de Cálculos e Análises - ScoreVision', () => {
  describe('xgCalculator', () => {
    test('calculateShotXG calcula valor válido com coordenadas', () => {
      const xg = calculateShotXG(95, 50, 'open play');
      assert.ok(xg >= 0 && xg <= 1, 'xG deve estar entre 0 e 1');
      assert.ok(xg >= 0.5, 'Chute muito próximo ao centro do gol deve ter alto xG');
    });

    test('calculateShotXG lida com penalty', () => {
      const xg = calculateShotXG(88, 50, 'penalty');
      assert.strictEqual(xg, 0.76, 'Pênalti deve ter xG padrão de 0.76');
    });

    test('estimateXGFromStats gera fallback quando não há coordenadas', () => {
      const stats = {
        shots_total: 10,
        shots_on_goal: 4,
        shots_inside_box: 6,
        shots_outside_box: 4,
      };
      const result = estimateXGFromStats(stats);
      assert.strictEqual(result.isEstimated, true);
      assert.ok(result.xg > 0, 'xG estimado deve ser maior que 0');
      assert.ok(result.xg < 3, 'xG estimado razoável para 10 finalizações');
    });

    test('calculateMatchXG calcula para ambos os times sem falhar em nulos', () => {
      const shots = [
        { is_home: true, x: 90, y: 50 },
        { is_home: false, x: 75, y: 40 },
      ];
      const matchXG = calculateMatchXG(shots);
      assert.ok(matchXG.homeXG > 0);
      assert.ok(matchXG.awayXG > 0);
    });
  });

  describe('winProbability', () => {
    test('calculateInitialWinProbability soma 1 e não gera NaN', () => {
      const prob = calculateInitialWinProbability(0, 0);
      assert.ok(!isNaN(prob.homeWin));
      assert.ok(!isNaN(prob.draw));
      assert.ok(!isNaN(prob.awayWin));
      const sum = Math.round((prob.homeWin + prob.draw + prob.awayWin) * 100) / 100;
      assert.strictEqual(sum, 1.0);
    });

    test('calculateLiveWinProbability lida com valores extremos sem divisão por zero', () => {
      const prob = calculateLiveWinProbability(0, 0, 0, 0, 90, 0, 0, 0);
      assert.ok(!isNaN(prob.homeWin));
      assert.ok(!isNaN(prob.draw));
      assert.ok(!isNaN(prob.awayWin));
      assert.ok(prob.homeWin >= 0 && prob.homeWin <= 1);
    });

    test('calculateLiveWinProbability reflete vantagem no placar', () => {
      const prob = calculateLiveWinProbability(3, 0, 2.5, 0.2, 80, 0.45, 0.30, 0.25);
      assert.ok(prob.homeWin > prob.awayWin, 'Time vencendo por 3 a 0 aos 80 deve ter probabilidade superior');
    });
  });

  describe('momentum', () => {
    test('calculateMomentumWindow divide em 50-50 quando zerado sem NaN', () => {
      const mom = calculateMomentumWindow({}, {});
      assert.strictEqual(mom.momentumHome, 50);
      assert.strictEqual(mom.momentumAway, 50);
      assert.strictEqual(mom.dominantTeam, 'neutral');
    });

    test('calculateMomentumWindow detecta dominância com estatísticas superiores', () => {
      const mom = calculateMomentumWindow(
        { shots_total: 15, shots_on_goal: 8, corners: 6, possession: 70 },
        { shots_total: 2, shots_on_goal: 0, corners: 1, possession: 30 }
      );
      assert.ok(mom.momentumHome > 65);
      assert.strictEqual(mom.dominantTeam, 'home');
    });
  });
});
