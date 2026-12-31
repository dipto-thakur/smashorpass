//web\lib\server\schemas.ts
import { z } from "zod";

export const URGENT = ["minor", "non_consensual", "sexual"];
export const Vote = z.object({ type: z.enum(["smash", "pass"]) });
export const Rate = z.object({ rating: z.number().int().min(1).max(10) });
export const Report = z.object({
  reason: z.enum(["non_consensual", "minor", "harassment", "sexual", "impersonation", "inappropriate", "other"]),
  description: z.string().max(500).optional(),
});
export const Act = z.object({
  id: z.string().max(32),
  action: z.enum(["approve", "remove", "delete", "dismiss", "flag"]),
  reason: z.string().max(300).optional(),
});