// ============================================
// ScoreVision - Configuração Socket.IO
// ============================================

import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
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

let io: SocketIOServer | null = null;

// Salas para partidas
const MATCH_ROOM_PREFIX = 'match:';
const LEAGUE_ROOM_PREFIX = 'league:';

// Tipos de eventos WebSocket
export enum SocketEventType {
  MATCH_EVENT = 'match_event',
  STATS_UPDATE = 'stats_update',
  INSIGHT_UPDATE = 'insight_update',
  WIN_PROBABILITY_UPDATE = 'win_probability_update',
  MATCH_STARTED = 'match_started',
  MATCH_FINISHED = 'match_finished',
  LIVE_MATCHES_UPDATE = 'live_matches_update',
}

// Inicializar Socket.IO
export function initializeSocketIO(httpServer: HTTPServer): SocketIOServer {
  if (io) {
    logger.warn('Socket.IO já inicializado');
    return io;
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.WS_CORS_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Configurar adapter Redis para escalar horizontalmente
  if (process.env.REDIS_HOST) {
    // Redis adapter is optional - can be added later for scaling
    logger.info('Redis adapter não configurado (opcional para scaling)');
  }

  // Middleware de autenticação (opcional para fase 2)
  io.use(async (_socket, next) => {
    // Na fase 2, verificar token JWT aqui
    // Por enquanto, permite conexões anônimas
    next();
  });

  // Eventos de conexão
  io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'Cliente conectado');

    // Cliente entra na sala de uma partida
    socket.on('join_match', (matchId: number) => {
      const room = `${MATCH_ROOM_PREFIX}${matchId}`;
      socket.join(room);
      logger.info({ socketId: socket.id, matchId }, 'Cliente entrou na sala da partida');
    });

    // Cliente sai da sala de uma partida
    socket.on('leave_match', (matchId: number) => {
      const room = `${MATCH_ROOM_PREFIX}${matchId}`;
      socket.leave(room);
      logger.info({ socketId: socket.id, matchId }, 'Cliente saiu da sala da partida');
    });

    // Cliente entra na sala de uma liga
    socket.on('join_league', (leagueId: number) => {
      const room = `${LEAGUE_ROOM_PREFIX}${leagueId}`;
      socket.join(room);
      logger.info({ socketId: socket.id, leagueId }, 'Cliente entrou na sala da liga');
    });

    // Cliente sai da sala de uma liga
    socket.on('leave_league', (leagueId: number) => {
      const room = `${LEAGUE_ROOM_PREFIX}${leagueId}`;
      socket.leave(room);
      logger.info({ socketId: socket.id, leagueId }, 'Cliente saiu da sala da liga');
    });

    // Cliente entra na sala de partidas ao vivo
    socket.on('join_live', () => {
      socket.join('live_matches');
      logger.info({ socketId: socket.id }, 'Cliente entrou na sala de partidas ao vivo');
    });

    // Cliente sai da sala de partidas ao vivo
    socket.on('leave_live', () => {
      socket.leave('live_matches');
      logger.info({ socketId: socket.id }, 'Cliente saiu da sala de partidas ao vivo');
    });

    // Evento de desconexão
    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, 'Cliente desconectado');
    });
  });

  logger.info('Socket.IO inicializado');
  return io;
}

// Enviar evento para uma partida específica
export function emitToMatch(matchId: number, event: SocketEventType, data: any): void {
  if (!io) {
    logger.warn('Socket.IO não inicializado');
    return;
  }

  const room = `${MATCH_ROOM_PREFIX}${matchId}`;
  io.to(room).emit(event, {
    type: event,
    data,
    timestamp: new Date().toISOString(),
  });

  logger.debug({ matchId, event }, 'Evento enviado para sala da partida');
}

// Enviar evento para uma liga específica
export function emitToLeague(leagueId: number, event: SocketEventType, data: any): void {
  if (!io) {
    logger.warn('Socket.IO não inicializado');
    return;
  }

  const room = `${LEAGUE_ROOM_PREFIX}${leagueId}`;
  io.to(room).emit(event, {
    type: event,
    data,
    timestamp: new Date().toISOString(),
  });

  logger.debug({ leagueId, event }, 'Evento enviado para sala da liga');
}

// Enviar evento para todos os clientes de partidas ao vivo
export function emitToLiveMatches(event: SocketEventType, data: any): void {
  if (!io) {
    logger.warn('Socket.IO não inicializado');
    return;
  }

  io.to('live_matches').emit(event, {
    type: event,
    data,
    timestamp: new Date().toISOString(),
  });

  logger.debug({ event }, 'Evento enviado para sala de partidas ao vivo');
}

// Enviar evento para todos os clientes conectados
export function emitToAll(event: SocketEventType, data: any): void {
  if (!io) {
    logger.warn('Socket.IO não inicializado');
    return;
  }

  io.emit(event, {
    type: event,
    data,
    timestamp: new Date().toISOString(),
  });

  logger.debug({ event }, 'Evento enviado para todos os clientes');
}

// Obter número de clientes conectados a uma sala
export function getRoomCount(room: string): number {
  if (!io) {
    return 0;
  }

  const roomInfo = io.sockets.adapter.rooms.get(room);
  return roomInfo ? roomInfo.size : 0;
}

// Obter número de clientes conectados a uma partida
export function getMatchRoomCount(matchId: number): number {
  const room = `${MATCH_ROOM_PREFIX}${matchId}`;
  return getRoomCount(room);
}

// Obter número total de clientes conectados
export function getTotalConnectedClients(): number {
  if (!io) {
    return 0;
  }

  return io.sockets.sockets.size;
}

// Fechar Socket.IO
export function closeSocketIO(): void {
  if (io) {
    io.close();
    io = null;
    logger.info('Socket.IO fechado');
  }
}

export default io;
