// ============================================
// ScoreVision - Rotas de Times
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  getAllTeams,
  getTeamById,
  getTeamsByCountry,
} from '../db/models/teams';
import { getMatchesByTeam } from '../db/models/matches';
import { getPlayersByTeam } from '../db/models/players';
import { sendError } from '../utils/errors';

// Schema de validação
const teamIdParamsSchema = z.object({
  id: z.coerce.number(),
});

const countryQuerySchema = z.object({
  country: z.string().optional(),
});

export default async function teamsRoutes(fastify: FastifyInstance) {
  // Buscar todos os times
  fastify.get('/', async (request: FastifyRequest<{ Querystring: { country?: string } }>, reply) => {
    const { country } = countryQuerySchema.parse(request.query);

    try {
      if (country) {
        const teams = await getTeamsByCountry(country);
        return reply.send({ teams });
      }

      const teams = await getAllTeams();
      return reply.send({ teams });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar times');
    }
  });

  // Buscar time por ID
  fastify.get('/:id', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = teamIdParamsSchema.parse(request.params);

    try {
      const team = await getTeamById(id);

      if (!team) {
        return sendError(reply, 404, 'Time não encontrado');
      }

      return reply.send({ team });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar time');
    }
  });

  // Buscar detalhes completos de um time
  fastify.get('/:id/details', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = teamIdParamsSchema.parse(request.params);

    try {
      const team = await getTeamById(id);

      if (!team) {
        return sendError(reply, 404, 'Time não encontrado');
      }

      // Buscar partidas e jogadores em paralelo
      const [matches, players] = await Promise.all([
        getMatchesByTeam(id, 10),
        getPlayersByTeam(id),
      ]);

      return reply.send({
        team,
        matches,
        players,
      });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar detalhes do time');
    }
  });

  // Buscar partidas de um time
  fastify.get('/:id/matches', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = teamIdParamsSchema.parse(request.params);

    try {
      const matches = await getMatchesByTeam(id);
      return reply.send({ matches });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar partidas do time');
    }
  });

  // Buscar jogadores de um time
  fastify.get('/:id/players', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = teamIdParamsSchema.parse(request.params);

    try {
      const players = await getPlayersByTeam(id);
      return reply.send({ players });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar jogadores do time');
    }
  });
}
