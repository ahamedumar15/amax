import { z } from "zod";

const count = z.number().int().min(0).max(10_000);
const round = count.nullable();
const fp = z.string().min(1).max(80);
const severity = z.enum(["blocker", "major", "minor"]);
const FindingInput = z.object({
  fp, severity, class: z.string().max(40).nullable(), text: z.string().min(1).max(300), file: z.string().max(500).nullable(),
  firstRound: round, lastRound: round, state: z.enum(["open", "resolved"]), resolvedRound: round,
});

export const ReviewInput = z.object({
  scope: z.enum(["change", "module-end", "covered-by"]),
  coveredBy: z.string().regex(/^\d{3,6}-[\w-]{1,100}$/).nullable(),
  rounds: count.optional(),
  findings: z.array(FindingInput).max(1000).optional(),
});
export type ReviewInput = z.infer<typeof ReviewInput>;

export const RoundFile = z.object({
  round: count, status: z.string(),
  findings: z.array(z.object({ fp, severity, class: z.string().max(40).nullish(), file: z.string().max(500).nullish(), message: z.string().min(1) })).optional(),
});
