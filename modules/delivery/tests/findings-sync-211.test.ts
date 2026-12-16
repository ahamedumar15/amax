import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { finding, reviewDb, reviewed, specRecord } from "./review-db";

describe.skipIf(!hasDb)("211 the push's counts and findings it stores (Postgres)", () => {
  let d: Awaited<ReturnType<typeof reviewDb>>;
  beforeAll(async () => { d = await reviewDb(); }, 120_000);
  afterAll(() => d?.db.t.drop());

  it("AC3 a change whose phase and findings both change counts once in updated and once in findings, split or not", async () => {
    await d.push([specRecord("501", reviewed(1, finding("a")), { phase: "building" }), specRecord("502", reviewed(1, finding("a")), { phase: "building" })]);
    const next = (n: string) => specRecord(n, reviewed(2, finding("a", { state: "resolved", resolvedRound: 2 })));
    const count = (r: { updated: number; findings: number }) => [r.updated, r.findings];
    const whole = await d.push([next("501")], { dryRun: true });
    const records = await d.push([{ ...next("502"), review: { scope: "change" as const, coveredBy: null } }], { dryRun: true });
    const batch = await d.push([next("502")], { dryRun: true });
    expect([count(whole), [records.updated, records.findings + batch.findings]]).toEqual([[1, 1], [1, 1]]);
    expect(count(await d.push([next("501")]))).toEqual([1, 1]);
  });

  it.each([
    ["released in the repo, not in amax", "503", "verified", "released", {}, [["F1", "resolved", 1, 2]]],
    ["held at a later phase in amax", "504", "verified", "building", {}, [["F1", "resolved", 1, 2]]],
    ["from an older commit", "505", "building", "building", { committedAt: "2026-10-01T00:00:00Z" }, [["F1", "open", 1, null]]],
  ])("AC1 a refused change %s: its findings follow the repo unless the commit is older", async (_, n, stored, pushed, o, want) => {
    await d.push([specRecord(n, reviewed(1, finding("a")), { phase: "building" })]);
    await d.db.t.owner`update delivery.proposal set phase = ${stored} where key = ${`FLT-${n}`}`;
    const r = await d.push([specRecord(n, reviewed(2, finding("a", { state: "resolved", resolvedRound: 2 })), { phase: pushed })], o);
    expect([r.skipped.length, await d.states(`FLT-${n}`)]).toEqual([1, want]);
  });
});
