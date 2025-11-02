export const getRateLimit = () => parseInt(process.env.RATE_LIMIT || '100', 10);
export const TTL = 60 * 60; // default 1 hour
