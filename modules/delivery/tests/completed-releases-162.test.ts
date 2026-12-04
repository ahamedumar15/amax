import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { createProject, createRelease, recordDeployment } from "../server/services";
import { recentlyCompleted } from "../server/completed";
import { deliveryOverview } from "../server/overview";
import { OPEN, releaseDb } from "./release-db";

// 162: the Overall summary's recently completed releases, newest first, on active projects, with who released each
// and, for a completed Prod release, its PROD release note to export.
describe.skipIf(!hasDb)("162 recently completed releases (Postgres)", () => {
  let db: Awaited<ReturnType<typeof releaseDb>>;
  const complete = async (projectKey: string, version: string, category: "prod" | "uat", ctx = db.admin()) => {
    const r = await createRelease(db.admin(), { ...OPEN, projectKey, version, category });
    await recordDeployment(ctx, { projectKey, version, environment: category === "prod" ? "Prod" : "UAT" });
    return r;
  };
  beforeAll(async () => {
    db = await releaseDb();
    await createProject(db.admin(), { key: "OLD", name: "Old project", client: "x", billing: "internal" });
    await complete("OLD", "o1", "prod");
    await db.t.owner`update delivery.project set status = 'closed' where key = 'OLD'`;
    for (const v of ["p1", "p2", "p3", "p4"]) await complete("RTK", v, "prod");
    const agent = { ...db.admin(), actor: { ...db.admin().actor, id: "agent:Claude" }, onBehalfOf: `user:${db.sahan.userId}` };
    await complete("RTK", "p5", "prod", agent as never);
    await complete("RTK", "u1", "uat");
  }, 180_000);
  afterAll(() => db?.t.drop());

  it("AC3 the five newest on active projects, newest first, each with its day and who recorded the completing deployment", async () => {
    const list = await recentlyCompleted(db.sahan);
    expect(list.map((r) => `${r.projectName} ${r.version}`)).toEqual(["Release tracking u1", "Release tracking p5", "Release tracking p4", "Release tracking p3", "Release tracking p2"]);
    expect(list[0].day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(list.map((r) => [r.by, r.agent])).toEqual([[db.sahan.name, false], [`Claude for ${db.sahan.name}`, true], [db.sahan.name, false], [db.sahan.name, false], [db.sahan.name, false]]);
    const part = await deliveryOverview(db.sahan);
    const rows = part.waiting!.filter((w) => w.group === "release");
    expect(rows.map((w) => [w.title, w.pin.tool, w.pin.args])).toEqual(list.map((r) => [`${r.projectName} ${r.version}`, "get_release", { releaseId: r.id }]));
    expect(part.groups).toEqual([{ group: "release", pin: { label: "Recently completed releases", tool: "list_releases", args: { status: "completed" } } }]);
  });

  it("AC4 a completed Prod release exports its PROD note; a UAT release offers none", async () => {
    const [uat, prod] = await recentlyCompleted(db.sahan, 2);
    expect([uat.version, uat.download]).toEqual(["u1", null]);
    expect([prod.version, prod.download]).toEqual(["p5", `/api/delivery/releases/${prod.id}/note?env=prod`]);
  });
});
