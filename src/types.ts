import type { Request as ExpressRequest } from 'express';

export type UserID = string;

export type AuthenticatedRequest = ExpressRequest & { user?: { id?: string } };

export interface RateLimitResult {
  count: number; // number of requests in window
  limit: number; // configured limit
  remaining: number; // limit - count
  resetAt: Date; // when window resets
}

// Websocket event payloads for rate limiter updates
export interface RateLimitUpdateEventPayload {
  userId: UserID;
  count: number;
  limit: number;
  remaining: number;
  // ISO strings because events serialize Dates over the wire
  resetAt: string;
  lastRequest: string;
}

export interface RateLimitExceededEventPayload {
  userId: UserID;
}

// Mapping of events the server emits to clients via socket.io
export interface ServerToClientEvents {
  'rate:update': (payload: RateLimitUpdateEventPayload) => void;
  'rate:limit_exceeded': (payload: RateLimitExceededEventPayload) => void;
}
