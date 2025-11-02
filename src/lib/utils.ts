import type { AuthenticatedRequest } from 'src/types';

/**
 * Extracts user ID from request headers or authenticated user object.
 * Express headers can be string | string[] | undefined, so we normalize them.
 * @param headerUserId - Value from req.headers['x-user-id']
 * @param requestUser - The authenticated user object from the request
 * @returns The extracted user ID or undefined
 */
export function extractUserId(
  headerUserId: string | string[] | undefined,
  requestUser: AuthenticatedRequest['user'],
): string | undefined {
  if (typeof headerUserId === 'string') {
    return headerUserId;
  }
  if (Array.isArray(headerUserId)) {
    return headerUserId[0];
  }
  return requestUser?.id;
}
