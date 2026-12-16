// ============================================
// ScoreVision - Rotas de Campeonatos
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  getAllLeagues,
  getLeagueById,
  getLeaguesByCountry,
} from '../db/models/leagues';
import { getStandings, getTopScorers } from '../db/models/statistics';
import { sendError } from '../utils/errors';

// Schema de validação
const leagueIdParamsSchema = z.object({
  id: z.coerce.number(),
});

const leagueQuerySchema = z.object({
  season: z.coerce.number().optional(),
});

const countryQuerySchema = z.object({
  country: z.string().optional(),
});

export default async function leaguesRoutes(fastify: FastifyInstance) {
  // Buscar todos os campeonatos
  fastify.get('/', async (request: FastifyRequest<{ Querystring: { country?: string } }>, reply) => {
    const { country } = countryQuerySchema.parse(request.query);

    try {
      if (country) {
        const leagues = await getLeaguesByCountry(country);
        return reply.send({ leagues });
      }

      const leagues = await getAllLeagues();
      return reply.send({ leagues });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar campeonatos');
    }
  });

  // Buscar campeonato por ID
  fastify.get('/:id', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = leagueIdParamsSchema.parse(request.params);

    try {
      const league = await getLeagueById(id);

      if (!league) {
        return sendError(reply, 404, 'Campeonato não encontrado');
      }

      return reply.send({ league });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar campeonato');
    }
  });

  // Buscar classificação de um campeonato
  fastify.get('/:id/standings', async (
    request: FastifyRequest<{ Params: { id: number }; Querystring: { season?: number } }>,
    reply
  ) => {
    const { id } = leagueIdParamsSchema.parse(request.params);
    const { season } = leagueQuerySchema.parse(request.query);

    try {
      const league = await getLeagueById(id);

      if (!league) {
        return sendError(reply, 404, 'Campeonato não encontrado');
      }

      // Se não passar season, usar a temporada atual
      const seasonId = season || league.current_season_id;

      if (!seasonId) {
        return sendError(reply, 400, 'Temporada não especificada');
      }

      const standings = await getStandings(id, seasonId);
      return reply.send({ standings });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar classificação');
    }
  });

  // Buscar artilheiros de um campeonato
  fastify.get('/:id/topscorers', async (
    request: FastifyRequest<{ Params: { id: number }; Querystring: { season?: number } }>,
    reply
  ) => {
    const { id } = leagueIdParamsSchema.parse(request.params);
    const { season } = leagueQuerySchema.parse(request.query);

    try {
      const league = await getLeagueById(id);

      if (!league) {
        return sendError(reply, 404, 'Campeonato não encontrado');
      }

      const seasonId = season || league.current_season_id;

      if (!seasonId) {
        return sendError(reply, 400, 'Temporada não especificada');
      }

      const topScorers = await getTopScorers(id, seasonId);
      return reply.send({ topScorers });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar artilheiros');
    }
  });
}
