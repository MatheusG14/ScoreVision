// ============================================
// ScoreVision - Rotas de Partidas
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  getMatchesByDate,
  getLiveMatches,
  getFinishedMatches,
  getUpcomingMatches,
  getMatchById,
  getMatchesByTeam,
  getMatchesByLeague,
} from '../db/models/matches';
import { getMatchEvents } from '../db/models/events';
import { getMatchStatistics } from '../db/models/statistics';
import { getMatchLineups, getLineupPlayers } from '../db/models/lineups';
import { getShots } from '../db/models/insights';
import { sendError } from '../utils/errors';

// Schema de validação
const dateQuerySchema = z.object({
  date: z.string().optional(),
});

const matchIdParamsSchema = z.object({
  id: z.coerce.number(),
});

const teamIdParamsSchema = z.object({
  id: z.coerce.number(),
});

const leagueIdParamsSchema = z.object({
  id: z.coerce.number(),
});

const leagueQuerySchema = z.object({
  season: z.coerce.number().optional(),
});

export default async function matchesRoutes(fastify: FastifyInstance) {
  // Buscar partidas por data
  fastify.get('/', async (request: FastifyRequest<{ Querystring: { date?: string } }>, reply) => {
    const { date } = dateQuerySchema.parse(request.query);

    // Se não passar data, usar hoje
    const today = new Date().toISOString().split('T')[0];
    const queryDate = date || today;

    try {
      const matches = await getMatchesByDate(queryDate);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas');
    }
  });

  // Buscar partidas ao vivo
  fastify.get('/live', async (_request, reply) => {
    try {
      const matches = await getLiveMatches();
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas ao vivo');
    }
  });

  // Buscar partidas finalizadas
  fastify.get('/finished', async (request: FastifyRequest<{ Querystring: { date?: string } }>, reply) => {
    const { date } = dateQuerySchema.parse(request.query);

    const today = new Date().toISOString().split('T')[0];
    const queryDate = date || today;

    try {
      const matches = await getFinishedMatches(queryDate);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas finalizadas');
    }
  });

  // Buscar partidas agendadas
  fastify.get('/upcoming', async (request: FastifyRequest<{ Querystring: { date?: string } }>, reply) => {
    const { date } = dateQuerySchema.parse(request.query);

    const today = new Date().toISOString().split('T')[0];
    const queryDate = date || today;

    try {
      const matches = await getUpcomingMatches(queryDate);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas agendadas');
    }
  });

  // Buscar partida por ID
  fastify.get('/:id', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const match = await getMatchById(id);

      if (!match) {
        return sendError(reply, 404, 'Partida não encontrada');
      }

      return reply.send({ match });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partida');
    }
  });

  // Buscar detalhes completos de uma partida
  fastify.get('/:id/details', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const match = await getMatchById(id);

      if (!match) {
        return sendError(reply, 404, 'Partida não encontrada');
      }

      // Buscar dados em paralelo
      const [events, statistics, lineups, shots] = await Promise.all([
        getMatchEvents(id),
        getMatchStatistics(id),
        getMatchLineups(id),
        getShots(id),
      ]);

      // Buscar jogadores de cada escalação
      const lineupsWithPlayers = await Promise.all(
        lineups.map(async (lineup) => {
          const players = await getLineupPlayers(lineup.id);
          return { ...lineup, players };
        })
      );

      return reply.send({
        match,
        events,
        statistics,
        lineups: lineupsWithPlayers,
        shots,
      });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar detalhes da partida');
    }
  });

  // Buscar eventos de uma partida
  fastify.get('/:id/events', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const events = await getMatchEvents(id);
      return reply.send({ events });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar eventos');
    }
  });

  // Buscar estatísticas de uma partida
  fastify.get('/:id/statistics', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const statistics = await getMatchStatistics(id);
      return reply.send({ statistics });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar estatísticas');
    }
  });

  // Buscar escalações de uma partida
  fastify.get('/:id/lineups', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const lineups = await getMatchLineups(id);

      // Buscar jogadores de cada escalação
      const lineupsWithPlayers = await Promise.all(
        lineups.map(async (lineup) => {
          const players = await getLineupPlayers(lineup.id);
          return { ...lineup, players };
        })
      );

      return reply.send({ lineups: lineupsWithPlayers });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar escalações');
    }
  });

  // Buscar chutes de uma partida (shot map)
  fastify.get('/:id/shots', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = matchIdParamsSchema.parse(request.params);

    try {
      const shots = await getShots(id);
      return reply.send({ shots });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar chutes');
    }
  });

  // Buscar partidas de um time
  fastify.get('/team/:id', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = teamIdParamsSchema.parse(request.params);

    try {
      const matches = await getMatchesByTeam(id);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas do time');
    }
  });

  // Buscar partidas de uma liga
  fastify.get('/league/:id', async (
    request: FastifyRequest<{ Params: { id: number }; Querystring: { season?: number } }>,
    reply
  ) => {
    const { id } = leagueIdParamsSchema.parse(request.params);
    const { season } = leagueQuerySchema.parse(request.query);

    try {
      const matches = await getMatchesByLeague(id, season);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas da liga');
    }
  });
}
