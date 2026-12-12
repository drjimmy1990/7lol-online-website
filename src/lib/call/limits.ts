import { z } from "zod";
import { rateLimiter } from "@/lib/rate-limit";

/**
 * Limits shared by more than one route. The assistant's card and the call for Mohamed are the
 * agent's tools, but anyone can post them by hand: 20 per address per 10 minutes, together.
 */
export const aiToolLimit = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20 });

/**
 * A live call's caller side (its stream and its signaling): a call trades a few dozen ICE
 * candidates, so 200 per address per 10 minutes leaves room and still stops a flood.
 */
export const liveSignalLimit = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 200 });

/** What one signaling message may carry: an SDP (a voice-only one is a few KB) or one candidate. */
export const signalSchema = {
  sdp: z.string().min(1).max(20_000),
  candidate: z.object({
    candidate: z.string().max(1000),
    sdpMid: z.string().max(64).nullable().optional(),
    sdpMLineIndex: z.number().int().min(0).max(64).nullable().optional(),
    usernameFragment: z.string().max(256).nullable().optional(),
  }),
};
