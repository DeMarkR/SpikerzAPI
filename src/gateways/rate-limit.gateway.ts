import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import type { DefaultEventsMap } from 'socket.io';
import { Injectable } from '@nestjs/common';
import type {
  RateLimitExceededEventPayload,
  RateLimitUpdateEventPayload,
  ServerToClientEvents,
} from 'src/types';

@WebSocketGateway({ cors: true })
@Injectable()
export class RateLimitGateway {
  @WebSocketServer()
  server: Server<DefaultEventsMap, ServerToClientEvents>;

  broadcastUpdate(payload: RateLimitUpdateEventPayload) {
    this.server.emit('rate:update', payload);
  }

  broadcastLimitExceeded(payload: RateLimitExceededEventPayload) {
    this.server.emit('rate:limit_exceeded', payload);
  }
}
