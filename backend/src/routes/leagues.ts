// ============================================
// ScoreVision - Rotas de Campeonatos
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  getAllLeagues,
  getLeagueById,
  getLeaguesByCountry,
  getSeasonsByLeague,
} from '../db/models/leagues';
import { getTopScorers } from '../db/models/statistics';
import { resolveClassificacao, formatoClassificacao, seasonYearForLeague } from '../services/standingsSync';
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
  // ?season= aceita o ANO da temporada (ex.: 2025), não o id interno.
  // A resposta inclui `meta` com status, fonte e data de atualização.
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

      const resultado = await resolveClassificacao(league, season);

      return reply.send({
        standings: resultado.standings,
        meta: {
          ...resultado.meta,
          format: formatoClassificacao(league),
        },
      });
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

      // ?season= é o ANO da temporada; resolve para o id interno em seasons
      const year = season || league.season || seasonYearForLeague(league);
      const seasons = await getSeasonsByLeague(id);
      const seasonRow = seasons.find((s) => s.year === year);

      if (!seasonRow) {
        return reply.send({ topScorers: [] });
      }

      const topScorers = await getTopScorers(id, seasonRow.id);
      return reply.send({ topScorers });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar artilheiros');
    }
  });
}
