// ============================================
// ScoreVision - Conexão Redis
// ============================================

import Redis from 'ioredis';
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss Z',
      ignore: 'pid,hostname',
    },
  } : undefined,
});

const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL)
  : new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: 3,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

// Eventos de conexão
redis.on('connect', () => {
  logger.info('Conectado ao Redis');
});

redis.on('ready', () => {
  logger.info('Redis pronto');
});

redis.on('error', (err) => {
  logger.error('Erro no Redis:', err);
});

redis.on('close', () => {
  logger.warn('Conexão Redis fechada');
});

// Funções auxiliares para cache
export async function get(key: string): Promise<string | null> {
  try {
    return await redis.get(key);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao obter do Redis');
    return null;
  }
}

export async function set(key: string, value: string, ttl?: number): Promise<'OK' | null> {
  try {
    if (ttl) {
      return await redis.setex(key, ttl, value);
    }
    return await redis.set(key, value);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao definir no Redis');
    return null;
  }
}

export async function del(key: string): Promise<number> {
  try {
    return await redis.del(key);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao deletar do Redis');
    return 0;
  }
}

export async function delPattern(pattern: string): Promise<number> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length === 0) return 0;
    return await redis.del(...keys);
  } catch (error) {
    logger.error({ error, pattern }, 'Erro ao deletar padrão do Redis');
    return 0;
  }
}

export async function exists(key: string): Promise<number> {
  try {
    return await redis.exists(key);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao verificar existência no Redis');
    return 0;
  }
}

// Função para cache com JSON
export async function getJSON<T = any>(key: string): Promise<T | null> {
  const value = await get(key);
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    logger.error({ error, key }, 'Erro ao fazer parse JSON do Redis');
    return null;
  }
}

export async function setJSON(key: string, value: any, ttl?: number): Promise<'OK' | null> {
  const serialized = JSON.stringify(value);
  return await set(key, serialized, ttl);
}

// Função para incrementar contador (rate limiting)
export async function incr(key: string): Promise<number> {
  try {
    return await redis.incr(key);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao incrementar no Redis');
    return 0;
  }
}

export async function expire(key: string, ttl: number): Promise<number> {
  try {
    return await redis.expire(key, ttl);
  } catch (error) {
    logger.error({ error, key }, 'Erro ao definir expiração no Redis');
    return 0;
  }
}

// Fechar conexão (para graceful shutdown)
export async function closeRedis(): Promise<void> {
  await redis.quit();
  logger.info('Conexão Redis fechada');
}

export default redis;
