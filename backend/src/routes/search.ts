// ============================================
// ScoreVision - Rotas de Busca Global
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { searchTeamsByName } from '../db/models/teams';
import { searchPlayersByName } from '../db/models/players';
import { getAllLeagues } from '../db/models/leagues';
import { sendError } from '../utils/errors';

// Schema de validação
const searchQuerySchema = z.object({
  q: z.string().min(1),
  type: z.enum(['team', 'player', 'league', 'all']).optional().default('all'),
  limit: z.coerce.number().min(1).max(50).optional().default(10),
});

export default async function searchRoutes(fastify: FastifyInstance) {
  // Busca global
  fastify.get('/', async (request: FastifyRequest<{ Querystring: { q: string; type?: string; limit?: number } }>, reply) => {
    const { q, type, limit } = searchQuerySchema.parse(request.query);

    try {
      const results: any = {
        query: q,
        teams: [],
        players: [],
        leagues: [],
      };

      // Buscar times
      if (type === 'all' || type === 'team') {
        results.teams = await searchTeamsByName(q, limit);
      }

      // Buscar jogadores
      if (type === 'all' || type === 'player') {
        results.players = await searchPlayersByName(q, limit);
      }

      // Buscar campeonatos (filtro simples no nome)
      if (type === 'all' || type === 'league') {
        const allLeagues = await getAllLeagues();
        results.leagues = allLeagues
          .filter(league =>
            league.name.toLowerCase().includes(q.toLowerCase()) ||
            (league.name_pt && league.name_pt.toLowerCase().includes(q.toLowerCase()))
          )
          .slice(0, limit);
      }

      return reply.send(results);
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar');
    }
  });
}
