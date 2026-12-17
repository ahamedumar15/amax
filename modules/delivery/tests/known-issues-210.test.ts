import { sql } from "drizzle-orm";
import { withTenant } from "@amax/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { ctxFor } from "../server/context";
import { closeFinding } from "../server/finding-state";
import { knownIssuesOf } from "../server/known-issues";
import { getRelease } from "../server/queries";
import { createRelease, recordDeployment } from "../server/services";
import { OPEN, T } from "./release-db";
import { finding, reviewDb, reviewed, specRecord } from "./review-db";

const covered = (by: string) => ({ scope: "covered-by" as const, coveredBy: by });

describe.skipIf(!hasDb)("210 a release's known issues, found-and-fixed and unsynced reviews (Postgres)", () => {
  let d: Awaited<ReturnType<typeof reviewDb>>;
  let hand = "";
  const issues = async (version: string) => {
    const r = (await getRelease(d.maya, "FLT", version))!;
    const k = await withTenant(d.db.app, T, (tx) => knownIssuesOf(tx, r.id));
    return { known: k.known.map((i) => [i.ref, i.from]), fixed: k.fixed.map((i) => i.ref), unavailable: k.unavailable };
  };
  const release = (version: string, proposalKeys: string[]) => createRelease(ctxFor(d.maya), { ...OPEN, projectKey: "FLT", version, proposalKeys });
  beforeAll(async () => {
    d = await reviewDb();
    await d.push([
      specRecord("510", reviewed(1, finding("old"), finding("gone", { state: "resolved", resolvedRound: 1 }))),
      specRecord("501", reviewed(2, finding("a"), finding("b", { state: "resolved", resolvedRound: 2 }), finding("c", { severity: "minor" }), finding("d"), finding("e", { severity: "blocker" }))),
      specRecord("502", covered("501-change")), specRecord("503", covered("599-change")), specRecord("504"),
      specRecord("520", reviewed(1, finding("x"), finding("y", { state: "resolved", resolvedRound: 1 }))), specRecord("521", covered("520-change")),
      specRecord("530", reviewed(1, finding("never"))),
    ]);
    await closeFinding(ctxFor(d.maya), { finding: "FLT-501-F4", reason: "Not a defect" });
    hand = (await d.db.q(sql`select p.key from delivery.proposal p join delivery.project j on j.id = p.project_id where j.key = 'FLT' and p.source is distinct from 'specclaw' and p.release_id is null order by p.key limit 1`))[0].key as string;
    await d.db.t.owner`update delivery.proposal set phase = 'verified' where key = ${hand}`;
    await release("v0.9.0", ["FLT-530"]);
    await release("v1.0.0", ["FLT-510"]);
    await recordDeployment(ctxFor(d.maya), { projectKey: "FLT", version: "v1.0.0", environment: "UAT" });
    await release("v2.0.0", ["FLT-501", "FLT-502", "FLT-503", "FLT-504", "FLT-521", hand]);
  }, 120_000);
  afterAll(() => d?.db.t.drop());

  it("AC1 AC2 AC5 lists open blockers and majors, a cover's outside the release, those carried from earlier deployed releases, the release's own fixes once, and every unsynced review", async () => {
    expect(await issues("v2.0.0")).toEqual({
      known: [["FLT-501-F5", null], ["FLT-501-F1", null], ["FLT-520-F1", null], ["FLT-510-F1", "v1.0.0"]],
      fixed: ["FLT-501-F2", "FLT-520-F2"],
      unavailable: ["FLT-503", "FLT-504", hand].sort(),
    });
    expect(await issues("v1.0.0")).toEqual({ known: [["FLT-510-F1", null]], fixed: ["FLT-510-F2"], unavailable: [] });
  });
});
