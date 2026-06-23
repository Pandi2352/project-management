import { io, Socket } from 'socket.io-client';
import { baseURL } from './apiClient';
import { getToken } from './authToken';

/**
 * Singleton Socket.IO client. The connection is authenticated with the same JWT
 * used for HTTP requests (sent in the handshake `auth.token`). Lifecycle is
 * driven by SocketProvider: connect on login, disconnect on logout.
 */
let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket?.connected) return socket;
  if (socket) {
    // A stale (disconnected) instance exists — refresh its token and reconnect.
    socket.auth = { token: getToken() };
    socket.connect();
    return socket;
  }

  socket = io(baseURL, {
    auth: { token: getToken() },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    autoConnect: true,
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
