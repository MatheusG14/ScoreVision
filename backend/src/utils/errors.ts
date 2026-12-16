// ============================================
// ScoreVision - Formato padrão de erro da API
// { error: { message, statusCode, details? } }
// ============================================

import type { FastifyReply } from 'fastify';

export interface ApiErrorBody {
  error: {
    message: string;
    statusCode: number;
    details?: { path: string; message: string }[];
  };
}

export function errorBody(
  statusCode: number,
  message: string,
  details?: ApiErrorBody['error']['details']
): ApiErrorBody {
  return { error: { message, statusCode, ...(details ? { details } : {}) } };
}

export function sendError(reply: FastifyReply, statusCode: number, message: string) {
  return reply.status(statusCode).send(errorBody(statusCode, message));
}
