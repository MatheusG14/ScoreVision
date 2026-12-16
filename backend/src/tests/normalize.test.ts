// ============================================
// Testes do normalizador API-Football → modelo único
// ============================================

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeFixture,
  normalizeFixtures,
  normalizeEvents,
  normalizeStatistics,
  normalizeLineups,
  normalizeStandings,
} from '../providers/normalize';

const fixtureBruto = {
  fixture: {
    id: 123,
    date: '2026-12-15T21:30:00+00:00',
    status: { short: 'LIVE', elapsed: 67, extra: 2 },
    venue: { name: 'Maracanã', city: 'Rio de Janeiro' },
  },
  league: { id: 71, name: 'Brasileirão Série A', season: 2025, round: 'Rodada 38', logo: 'http://x/l.png' },
  teams: {
    home: { id: 1, name: 'Flamengo', logo: 'http://x/fla.png', code: 'FLA' },
    away: { id: 2, name: 'Palmeiras', logo: 'http://x/pal.png' },
  },
  goals: { home: 2, away: 1 },
};

describe('normalizeFixture', () => {
  test('converte partida ao vivo corretamente', () => {
    const j = normalizeFixture(fixtureBruto);
    assert.equal(j.id, 123);
    assert.equal(j.status, 'AO_VIVO');
    assert.equal(j.minuto, 67);
    assert.equal(j.minutoExtra, 2);
    assert.equal(j.placarCasa, 2);
    assert.equal(j.placarFora, 1);
    assert.equal(j.casa.nome, 'Flamengo');
    assert.equal(j.casa.sigla, 'FLA');
    assert.equal(j.campeonatoId, 71);
    assert.equal(j.estadio, 'Maracanã');
  });

  test('mapeia status corretamente', () => {
    const casos: [string, string][] = [
      ['NS', 'AGENDADO'],
      ['HT', 'INTERVALO'],
      ['FT', 'FINALIZADO'],
      ['PST', 'SUSPENSO'],
      ['AWD', 'ADIADO'],
      ['CANC', 'CANCELADO'],
    ];
    for (const [short, esperado] of casos) {
      const j = normalizeFixture({ ...fixtureBruto, fixture: { ...fixtureBruto.fixture, status: { short } } });
      assert.equal(j.status, esperado, `status ${short} deveria ser ${esperado}`);
    }
  });

  test('normalizeFixtures retorna lista vazia sem response', () => {
    assert.deepEqual(normalizeFixtures({}), []);
    assert.deepEqual(normalizeFixtures({ response: null }), []);
  });
});

describe('normalizeEvents', () => {
  test('classifica tipos de evento', () => {
    const resp = {
      response: [
        { time: { elapsed: 10 }, team: { id: 1 }, player: { id: 9, name: 'Fulano' }, type: 'Goal', detail: 'Normal Goal' },
        { time: { elapsed: 20 }, team: { id: 1 }, player: { name: 'Ciclano' }, type: 'Card', detail: 'Yellow Card' },
        { time: { elapsed: 30 }, team: { id: 2 }, player: { name: 'Beltrano' }, type: 'Card', detail: 'Red Card' },
        { time: { elapsed: 40 }, team: { id: 1 }, type: 'subst', detail: 'Substitution 1' },
        { time: { elapsed: 50 }, team: { id: 1 }, player: { name: 'X' }, type: 'Goal', detail: 'Own Goal' },
      ],
    };
    const evs = normalizeEvents(resp);
    assert.equal(evs.length, 5);
    assert.equal(evs[0].tipo, 'GOL');
    assert.equal(evs[1].tipo, 'CARTAO_AMARELO');
    assert.equal(evs[2].tipo, 'CARTAO_VERMELHO');
    assert.equal(evs[3].tipo, 'SUBSTITUICAO');
    assert.equal(evs[4].tipo, 'GOL_CONTRA');
  });
});

describe('normalizeStatistics', () => {
  test('gera pares casa/fora por categoria', () => {
    const resp = {
      response: [
        {
          team: { id: 1 },
          statistics: [
            { type: 'Ball Possession', value: '58%' },
            { type: 'Shots on Goal', value: 6 },
          ],
        },
        {
          team: { id: 2 },
          statistics: [
            { type: 'Ball Possession', value: '42%' },
            { type: 'Shots on Goal', value: 3 },
          ],
        },
      ],
    };
    const stats = normalizeStatistics(resp);
    const posse = stats.find((s) => s.chave === 'posse');
    assert.ok(posse);
    assert.equal(posse?.casa, 58);
    assert.equal(posse?.fora, 42);
    const chutes = stats.find((s) => s.chave === 'chutes_no_gol');
    assert.equal(chutes?.casa, 6);
    assert.equal(chutes?.fora, 3);
  });
});

describe('normalizeLineups', () => {
  test('separa titulares e reservas', () => {
    const resp = {
      response: [
        {
          team: { id: 1, name: 'Flamengo' },
          formation: '4-3-3',
          coach: { name: 'Técnico X' },
          startXI: [{ player: { id: 1, name: 'Goleiro', number: 1, pos: 'G' } }],
          substitutes: [{ player: { id: 2, name: 'Reserva', number: 20, pos: 'M' } }],
        },
      ],
    };
    const esc = normalizeLineups(resp);
    assert.equal(esc.length, 1);
    assert.equal(esc[0].formacao, '4-3-3');
    assert.equal(esc[0].tecnico, 'Técnico X');
    assert.equal(esc[0].titulares.length, 1);
    assert.equal(esc[0].reservas.length, 1);
  });
});

describe('normalizeStandings', () => {
  test('converte classificação', () => {
    const resp = {
      response: [
        {
          league: { id: 71, name: 'Brasileirão', season: 2025 },
          standings: [[
            {
              rank: 1,
              team: { id: 2, name: 'Palmeiras', logo: 'x' },
              all: { played: 28, win: 18, draw: 7, lose: 3, goals: { for: 52, against: 21 }, points: 61 },
            },
          ]],
        },
      ],
    };
    const cls = normalizeStandings(resp);
    assert.equal(cls.length, 1);
    const t = cls[0].times[0];
    assert.equal(t.posicao, 1);
    assert.equal(t.time.nome, 'Palmeiras');
    assert.equal(t.pontos, 61);
    assert.equal(t.saldoGols, 31);
    assert.equal(t.aproveitamento, 73);
  });
});
