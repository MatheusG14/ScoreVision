// ============================================
// ScoreVision - Handler global de erros do Fastify
// ============================================

import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { errorBody } from './utils/errors';

export function registerErrorHandler(fastify: FastifyInstance): void {
  fastify.setErrorHandler((error, request, reply) => {
    // Validação de entrada (zod) -> 400, nunca 500
    if (error instanceof ZodError) {
      const details = error.issues.map((issue) => ({
        path: issue.path.join('.') || '(raiz)',
        message: issue.message,
      }));
      const message =
        'Parâmetros inválidos: ' + details.map((d) => `${d.path}: ${d.message}`).join('; ');
      request.log.info({ details }, 'Requisição inválida');
      return reply.status(400).send(errorBody(400, message, details));
    }

    const statusCode =
      typeof error.statusCode === 'number' && error.statusCode >= 400 ? error.statusCode : 500;

    if (statusCode >= 500) {
      // Detalhes internos só vão para o log, nunca para o cliente
      request.log.error(error);
      return reply.status(statusCode).send(errorBody(statusCode, 'Erro interno do servidor'));
    }

    request.log.warn({ err: error }, 'Erro de requisição');
    return reply.status(statusCode).send(errorBody(statusCode, error.message));
  });

  fastify.setNotFoundHandler((_request, reply) => {
    reply.status(404).send(errorBody(404, 'Rota não encontrada'));
  });
}
