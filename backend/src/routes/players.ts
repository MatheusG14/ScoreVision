// ============================================
// ScoreVision - Rotas de Jogadores
// ============================================

import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  getPlayerById,
} from '../db/models/players';
import { sendError } from '../utils/errors';

// Schema de validação
const playerIdParamsSchema = z.object({
  id: z.coerce.number(),
});

export default async function playersRoutes(fastify: FastifyInstance) {
  // Buscar jogador por ID
  fastify.get('/:id', async (request: FastifyRequest<{ Params: { id: number } }>, reply) => {
    const { id } = playerIdParamsSchema.parse(request.params);

    try {
      const player = await getPlayerById(id);

      if (!player) {
        return sendError(reply, 404, 'Jogador não encontrado');
      }

      return reply.send({ player });
    } catch (error) {
      fastify.log.error(error);
      return sendError(reply, 500, 'Erro ao buscar jogador');
    }
  });
}
