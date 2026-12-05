import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hasDb } from "@amax/db/testdb";
import type { Viewer } from "@amax/auth";
import { createRegistry } from "@amax/mcp";
import { completeGitHubConnect } from "../contracts";
import gitAccounts from "../module";
import { gitAccountsOverview } from "../overview";
import { ctxFor } from "../server/context";
import { peopleDatabase } from "./people-164";

// 164: an Admin, or a PM for the people on the projects they manage, sees who hasn't connected GitHub.
describe.skipIf(!hasDb)("164 GitHub alerts for others (Postgres)", () => {
  let db: Awaited<ReturnType<typeof peopleDatabase>>;
  const registry = createRegistry([gitAccounts]);
  beforeAll(async () => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-16T08:00:00Z") }); db = await peopleDatabase(); }, 180_000);
  afterAll(() => { vi.useRealTimers(); return db?.drop(); });
  const alerts = async (who: string) => ((await gitAccountsOverview(await db.as(who))).waiting ?? []).filter((w) => w.id !== "git-accounts.connect-github");
  const listed = async (who: string) => ((await registry.call(await db.as(who), "list_people_without_github", {}, { source: "mcp" })) as { name: string }[]).map((p) => p.name);

  it.each([
    ["kasun", "an Engineer"],
    ["ayesha", "a project's manager who isn't a PM"],
  ])("AC4 %s, %s, sees no alert about anyone else", async (who) => {
    expect([await alerts(who), await listed(who)]).toEqual([[], []]);
  });

  it("AC4 a PM sees the people on the projects they manage this month, named with the project, pinned to the person", async () => {
    const rows = await alerts("nimal");
    expect(rows.map((r) => [r.title, r.detail, r.action, r.pin.tool, r.snoozeDays])).toEqual([["Kasun Dias hasn't connected GitHub", "Fleet Tracker · their commits aren't credited to them", "Ask amax · Remind to connect", "get_person", 30]]);
    expect(rows[0].prompt).toBe("Remind Kasun Dias to connect GitHub");
  });

  it("AC5 an Admin sees two people by name, longest first, and the rest as one alert pinned to the full list", async () => {
    const all = await listed("maya");
    const rows = await alerts("maya");
    expect(all).not.toContain("Maya Fernando");
    expect(rows.map((r) => r.title)).toEqual([`${all[0]} hasn't connected GitHub`, `${all[1]} hasn't connected GitHub`, `${all.length - 2} more people haven't connected GitHub`]);
    expect(rows[2].pin).toEqual({ label: "People without GitHub", tool: "list_people_without_github", args: {} });
    // e2e: every alert has Not now, so none of them sorts behind the oldest decisions and out of the summary's six.
    expect(rows.map((r) => r.snoozeDays)).toEqual([30, 30, 30]);
  });

  it("AC7 an alert clears once the person connects", async () => {
    const kasun: Viewer = await db.as("kasun");
    const r = (await db.registry.call(kasun, "connect_github", {}, { source: "mcp" })) as { open: { url: string } };
    await completeGitHubConnect(ctxFor(kasun), { state: new URL(r.open.url).searchParams.get("state")!, code: "good" });
    expect([await alerts("nimal"), (await listed("maya")).includes("Kasun Dias")]).toEqual([[], false]);
  });
});
