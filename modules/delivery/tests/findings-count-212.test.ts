import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { ctxFor } from "../server/context";
import { syncSpecclaw } from "../sync/import";
import { splitPush } from "../sync/push-batches";
import { finding, reviewDb, reviewed, specRecord } from "./review-db";

const resolved = () => reviewed(2, finding("a", { state: "resolved", resolvedRound: 2 }));
const moved = { ...reviewed(1, finding("a")), scope: "covered-by" as const, coveredBy: "209-sync-review-findings" };
const CASES = [
  ["a finding moved", 0, resolved(), "building", [0, 1]],
  ["only the scope moved", 1, moved, "building", [1, 0]],
  ["the phase and a finding moved", 2, resolved(), "verified", [1, 1]],
  ["nothing moved", 3, reviewed(1, finding("a")), "building", [0, 0]],
  ["a new change with findings", 4, reviewed(1, finding("a")), "building", [0, 1]],
] as const;

describe.skipIf(!hasDb).each(["push", "self-sync"])("212 findings counted only when a finding moved, by the %s (Postgres)", (path) => {
  let d: Awaited<ReturnType<typeof reviewDb>>;
  const records = CASES.slice(0, 4).map((_, i) => specRecord(`60${i}`, reviewed(1, finding("a")), { phase: "building" }));
  const sync = (recs: typeof records) => path === "push" ? d.push(recs)
    : syncSpecclaw(d.db.app, ctxFor(d.maya), { projectKey: "FLT", projectName: "Fleet Tracker", client: "x", records: recs, sha: "abc1234", committedAt: d.at() });
  beforeAll(async () => {
    d = await reviewDb();
    await sync(records);
  }, 120_000);
  afterAll(() => d?.db.t.drop());

  it.each(CASES)("AC2 %s: [updated, findings]", async (_, i, review, phase, want) => {
    records[i] = specRecord(`60${i}`, review, { phase });
    const r = await sync(records);
    expect([r.updated, r.findings]).toEqual(want);
  });
});

describe.skipIf(!hasDb)("212 a findings batch stores only the review (Postgres)", () => {
  let d: Awaited<ReturnType<typeof reviewDb>>;
  beforeAll(async () => {
    d = await reviewDb();
    await d.push(["610", "611", "612"].map((n) => specRecord(n, reviewed(1, finding("a")), { phase: "building" })));
  }, 120_000);
  afterAll(() => d?.db.t.drop());

  it("AC3 reviewOnly stores findings, skips a shared number without asking a person, never writes the proposal, and its row says only findings", async () => {
    const next = (n: string, o: object = {}) => specRecord(n, resolved(), { phase: "verified", ...o });
    const r = await d.push([next("610"), next("611"), next("611", { dir: "611-other" })], { reviewOnly: true, sha: "6100000" });
    const [row] = await d.db.t.owner`select created, updated, unchanged, withdrawn, findings, needs_review from delivery.sync_push where sha = '6100000'`;
    expect([r.findings, r.updated, r.unchanged, r.skipped.length, (await d.db.row("FLT-610")).phase, await d.states("FLT-610"), await d.states("FLT-611"), { ...row }])
      .toEqual([1, 0, 0, 1, "building", [["F1", "resolved", 1, 2]], [["F1", "open", 1, null]], { created: 0, updated: 0, unchanged: 0, withdrawn: 0, findings: 1, needs_review: false }]);
  });

  it("AC2 a split push counts a scope move alone as updated; AC3 a preview's findings batch counts a change the main batch would create", async () => {
    const scoped = specRecord("612", { ...reviewed(1, finding("a")), scope: "covered-by", coveredBy: "209-sync-review-findings" }, { phase: "building" });
    const { records, reviewBatches } = splitPush([scoped, specRecord("698")] as never, JSON.stringify([scoped]).length);
    const counts = [];
    for (const [i, batch] of [records, ...reviewBatches].entries()) counts.push(await d.push(batch as never, { sha: "6120000", ...(i ? { reviewOnly: true } : {}) }));
    const fresh = specRecord("699", reviewed(1, finding("a")));
    const [preview, applied] = [await d.push([fresh], { reviewOnly: true, dryRun: true }), await d.push([fresh], { reviewOnly: true })];
    expect([counts.map((c) => [c.updated, c.findings]), preview.findings, applied.findings, applied.skipped]).toEqual([[[1, 0], [0, 0]], 1, 0, ["FLT-699: review not stored: no proposal for it yet"]]);
  });
});
