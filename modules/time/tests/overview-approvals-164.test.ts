import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { createRegistry } from "@amax/mcp";
import manifest from "../module";
import { timeOverview } from "../server/overview";
import { timeDb } from "./db";

// 164: the Overview's timesheet approvals, one row per person and week, each pinned to that person-week.
describe.skipIf(!hasDb)("164 timesheet approvals per person (Postgres)", () => {
  let db: Awaited<ReturnType<typeof timeDb>>;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-16T08:00:00Z") }); db = await timeDb(); }, 60_000);
  afterAll(() => { vi.useRealTimers(); return db?.t.drop(); });

  it.each([
    ["maya", ["Nimal Silva", "Kasun Dias", "Ayesha Rahman"]],
    ["nimal", ["Kasun Dias"]],
  ])("AC1 %s sees one row for each W42 timesheet they may approve, with its period, hours and status", async (who, people) => {
    const rows = (await timeOverview(await db.as(who as never), {})).waiting!;
    expect(rows.map((r) => r.title)).toEqual(people.map((p) => `${p}, W42 timesheet`));
    expect(rows.map((r) => [r.group, r.context, r.since])).toEqual(people.map(() => ["approval", "Oct 12 – Oct 18", "2026-10-15T17:30:00.000Z"]));
    expect(rows.every((r) => /^\d+(\.\d)? h, \d+% from agents · Submitted$/.test(r.detail!))).toBe(true);
  });

  it("AC2 each row's pin opens that person's week, and Review names the person", async () => {
    const maya = await db.as("maya");
    const registry = createRegistry([manifest]);
    for (const row of (await timeOverview(maya, {})).waiting!) {
      const person = row.title.split(",")[0];
      expect([row.pin.tool, row.prompt]).toEqual(["get_timesheet", `Review ${person}'s W42 timesheet`]);
      const week = (await registry.call(maya, row.pin.tool, row.pin.args, { source: "chat" })) as { personName: string; week: string };
      expect([week.personName, week.week]).toEqual([person, "2026-W42"]);
    }
  });
});
