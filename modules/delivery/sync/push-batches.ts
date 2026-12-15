import type { SpecRecord } from "./specclaw";

export const MAX_BYTES = 1_000_000;
const MAX_RECORDS = 200;
const size = (x: unknown) => Buffer.byteLength(JSON.stringify(x));

const withoutFindings = (r: SpecRecord): SpecRecord => (r.review?.findings ? { ...r, review: { scope: r.review.scope, coveredBy: r.review.coveredBy } } : r);

export function splitPush(records: SpecRecord[], maxBytes = MAX_BYTES): { records: SpecRecord[]; reviewBatches: SpecRecord[][] } {
  if (size(records) <= maxBytes) return { records, reviewBatches: [] };
  const reviewBatches: SpecRecord[][] = [];
  let used = maxBytes;
  for (const { commits: _, ...r } of records.filter((x) => x.review?.findings)) {
    const bytes = size(r);
    if (used + bytes > maxBytes || reviewBatches.at(-1)!.length === MAX_RECORDS) { reviewBatches.push([]); used = 0; }
    reviewBatches.at(-1)!.push(r);
    used += bytes;
  }
  return { records: records.map(withoutFindings), reviewBatches };
}
