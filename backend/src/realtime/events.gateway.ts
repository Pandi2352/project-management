import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Real-time gateway. Authenticates each socket with the same JWT used for HTTP,
 * places every client in a personal `user:<id>` room, and lets clients opt into
 * `project:<id>` rooms while viewing a project board.
 *
 * Other services call emitToUser()/emitToProject() to push live updates.
 */
@WebSocketGateway({
  cors: {
    origin: process.env.APP_FRONTEND_URL || 'http://localhost:7000',
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(EventsGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  handleConnection(client: Socket) {
    try {
      const raw =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers.authorization || '').replace('Bearer ', '');
      if (!raw) {
        client.disconnect(true);
        return;
      }
      const payload = this.jwt.verify<{ sub: string }>(raw, {
        secret: this.config.get<string>('jwt.secret'),
      });
      const userId = payload.sub;
      client.data.userId = userId;
      client.join(`user:${userId}`);
    } catch {
      // Invalid / expired token — refuse the connection.
      client.disconnect(true);
    }
  }

  handleDisconnect(_client: Socket) {
    // Rooms are cleaned up automatically by socket.io on disconnect.
  }

  @SubscribeMessage('join:project')
  joinProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() projectId: string,
  ) {
    if (projectId) client.join(`project:${projectId}`);
  }

  @SubscribeMessage('leave:project')
  leaveProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() projectId: string,
  ) {
    if (projectId) client.leave(`project:${projectId}`);
  }

  /** Push an event to a single user (all their open tabs/devices). */
  emitToUser(userId: string, event: string, payload: unknown) {
    if (!userId) return;
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  /** Push an event to everyone currently viewing a project. */
  emitToProject(projectId: string, event: string, payload: unknown) {
    if (!projectId) return;
    this.server.to(`project:${projectId}`).emit(event, payload);
  }
}
