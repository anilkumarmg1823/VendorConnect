import { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { ALLOWED_ORIGINS } from '../constants';
import { verifyToken } from '../utils/jwt';

let io: SocketIOServer | null = null;

export function initializeSocketIO(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: ALLOWED_ORIGINS,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (token) {
      try {
        const decoded = verifyToken(token);
        socket.join(`user:${decoded.userId}`);
        socket.join(`role:${decoded.role}`);
      } catch {
        // Unauthenticated sockets can still listen to public marketplace updates
      }
    }

    socket.join('marketplace');

    socket.on('join:vendor', (vendorId: string) => {
      if (typeof vendorId === 'string' && vendorId.length > 0) {
        socket.join(`vendor:${vendorId}`);
      }
    });

    socket.on('disconnect', () => {
      // Socket cleaned up automatically
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitEvent(event: string, payload: unknown, room?: string) {
  if (!io) return;
  if (room) {
    io.to(room).emit(event, payload);
  } else {
    io.emit(event, payload);
  }
}
