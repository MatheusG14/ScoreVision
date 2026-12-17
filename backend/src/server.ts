// ============================================
// ScoreVision - Servidor Fastify
// ============================================

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { createServer } from 'http';
import { closePool } from './db/connection';
import { closeRedis } from './db/redis';
import { initializeSocketIO, closeSocketIO } from './socket';
import matchesRoutes from './routes/matches';
import leaguesRoutes from './routes/leagues';
import teamsRoutes from './routes/teams';
import playersRoutes from './routes/players';
import searchRoutes from './routes/search';
import providerRoutes from './routes/provider';
import iaRoutes from './routes/ia';
import { registerErrorHandler } from './errorHandler';

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    } : undefined,
  },
});

// Tratamento de erros e 404 (formato { error: { message, statusCode } })
registerErrorHandler(fastify);

// Registrar plugins
fastify.register(cors, {
  origin: process.env.WS_CORS_ORIGIN || 'http://localhost:3000',
});

fastify.register(helmet);

fastify.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

// Health check
fastify.get('/health', async (_request, _reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Registrar rotas
fastify.register(matchesRoutes, { prefix: '/api/matches' });
fastify.register(leaguesRoutes, { prefix: '/api/leagues' });
fastify.register(teamsRoutes, { prefix: '/api/teams' });
fastify.register(playersRoutes, { prefix: '/api/players' });
fastify.register(searchRoutes, { prefix: '/api/search' });
fastify.register(providerRoutes);
fastify.register(iaRoutes);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  fastify.log.info({ signal }, 'Recebendo sinal de shutdown');

  await fastify.close();
  await closePool();
  await closeRedis();
  closeSocketIO();

  fastify.log.info('Servidor encerrado');
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Iniciar servidor
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001');
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`Servidor API rodando na porta ${port}`);

    // WebSocket: porta separada (dev) ou mesma porta da API (produção,
    // ex.: Railway só expõe uma porta por serviço)
    const wsPort = process.env.WS_PORT;
    if (wsPort) {
      const httpServer = createServer();
      initializeSocketIO(httpServer);
      httpServer.listen(parseInt(wsPort), '0.0.0.0', () => {
        fastify.log.info(`Servidor WebSocket rodando na porta ${wsPort}`);
      });
    } else {
      initializeSocketIO(fastify.server);
      fastify.log.info('Socket.IO anexado à porta da API');
    }
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
