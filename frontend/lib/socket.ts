// ============================================
// ScoreVision - Cliente Socket.IO
// ============================================

import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3002';

let socket: Socket | null = null;

export enum SocketEventType {
  MATCH_EVENT = 'match_event',
  STATS_UPDATE = 'stats_update',
  INSIGHT_UPDATE = 'insight_update',
  WIN_PROBABILITY_UPDATE = 'win_probability_update',
  MATCH_STARTED = 'match_started',
  MATCH_FINISHED = 'match_finished',
  LIVE_MATCHES_UPDATE = 'live_matches_update',
}

export interface SocketMessage {
  type: SocketEventType;
  data: any;
  timestamp: string;
}

export function initializeSocket(): Socket {
  if (socket) {
    return socket;
  }

  socket = io(WS_URL, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('Conectado ao WebSocket');
  });

  socket.on('disconnect', () => {
    console.log('Desconectado do WebSocket');
  });

  socket.on('error', (error) => {
    console.error('Erro no WebSocket:', error);
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinMatch(matchId: number): void {
  if (socket) {
    socket.emit('join_match', matchId);
  }
}

export function leaveMatch(matchId: number): void {
  if (socket) {
    socket.emit('leave_match', matchId);
  }
}

export function joinLeague(leagueId: number): void {
  if (socket) {
    socket.emit('join_league', leagueId);
  }
}

export function leaveLeague(leagueId: number): void {
  if (socket) {
    socket.emit('leave_league', leagueId);
  }
}

export function joinLiveMatches(): void {
  if (socket) {
    socket.emit('join_live');
  }
}

export function leaveLiveMatches(): void {
  if (socket) {
    socket.emit('leave_live');
  }
}

export function onMatchEvent(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.MATCH_EVENT, callback);
  }
}

export function onStatsUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.STATS_UPDATE, callback);
  }
}

export function onInsightUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.INSIGHT_UPDATE, callback);
  }
}

export function onWinProbabilityUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.WIN_PROBABILITY_UPDATE, callback);
  }
}

export function onMatchStarted(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.MATCH_STARTED, callback);
  }
}

export function onMatchFinished(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.MATCH_FINISHED, callback);
  }
}

export function onLiveMatchesUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.on(SocketEventType.LIVE_MATCHES_UPDATE, callback);
  }
}

export function offMatchEvent(callback: (data: any) => void): void {
  if (socket) {
    socket.off(SocketEventType.MATCH_EVENT, callback);
  }
}

export function offStatsUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.off(SocketEventType.STATS_UPDATE, callback);
  }
}

export function offInsightUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.off(SocketEventType.INSIGHT_UPDATE, callback);
  }
}

export function offWinProbabilityUpdate(callback: (data: any) => void): void {
  if (socket) {
    socket.off(SocketEventType.WIN_PROBABILITY_UPDATE, callback);
  }
}
