import { rateLimiter } from "@/lib/rate-limit";

/**
 * Limits shared by more than one route. The assistant's card and the call for Mohamed are the
 * agent's tools, but anyone can post them by hand: 20 per address per 10 minutes, together.
 */
export const aiToolLimit = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20 });
