// ============================================
// ScoreVision - Conexão PostgreSQL
// ============================================

import { Pool, PoolConfig } from 'pg';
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

const poolConfig: PoolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, max: 20, idleTimeoutMillis: 30000, connectionTimeoutMillis: 2000 }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'scorevision',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      max: 20, // Máximo de conexões no pool
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

const pool = new Pool(poolConfig);

// Testar conexão
pool.on('connect', () => {
  logger.info('Conectado ao PostgreSQL');
});

pool.on('error', (err) => {
  logger.error('Erro no pool PostgreSQL:', err);
  process.exit(-1);
});

// Função para executar queries
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug({ query: text, duration, rows: result.rowCount }, 'Query executada');
    return result.rows as T[];
  } catch (error) {
    logger.error({ error, query: text }, 'Erro na query');
    throw error;
  }
}

// Função para executar uma única linha
export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows.length > 0 ? rows[0] : null;
}

// Função para executar inserts/updates e retornar o resultado
export async function execute(text: string, params?: any[]): Promise<any> {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug({ query: text, duration, rows: result.rowCount }, 'Query executada');
    return result;
  } catch (error) {
    logger.error({ error, query: text }, 'Erro na query');
    throw error;
  }
}

// Fechar conexão (para graceful shutdown)
export async function closePool(): Promise<void> {
  await pool.end();
  logger.info('Pool PostgreSQL fechado');
}

export default pool;
