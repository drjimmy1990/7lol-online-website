import { z } from "zod";
import { QUESTION_MIN } from "./contact-format";

export { normalizeEmail, normalizePhone } from "./contact-format";

/** What the chat widget sends to /api/ask. `website` is a honeypot: people never fill it. */
export const askSchema = z.object({
  question: z.string().trim().min(QUESTION_MIN).max(1500),
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(5).max(120),
  email: z.string().trim().max(160).optional(),
  page: z.string().trim().max(200).default("/"),
  website: z.string().max(200).optional(),
});
