import { z } from "zod";

const round = z.number().int().min(0).max(10_000).nullable();
const FindingInput = z.object({
  fp: z.string().min(1).max(80), severity: z.enum(["blocker", "major", "minor"]), class: z.string().max(40).nullable(), text: z.string().min(1).max(300), file: z.string().max(500).nullable(),
  firstRound: round, lastRound: round, state: z.enum(["open", "resolved"]), resolvedRound: round,
});

export const ReviewInput = z.object({
  scope: z.enum(["change", "module-end", "covered-by"]),
  coveredBy: z.string().regex(/^\d{3,6}-[\w-]{1,100}$/).nullable(),
  rounds: z.number().int().min(0).max(10_000).optional(),
  findings: z.array(FindingInput).max(1000).optional(),
});
export type ReviewInput = z.infer<typeof ReviewInput>;
