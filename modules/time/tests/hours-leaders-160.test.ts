import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { hasDb } from "@amax/db/testdb";
import { withTenant } from "@amax/db";
import { currentMonth } from "@amax/delivery/contracts";
import { weekTotals } from "../contracts";
import { hoursLeaders } from "../server/leaders";
import { timeOverview } from "../server/overview";
import manifest from "../module";
import { T, timeDb } from "./db";

describe.skipIf(!hasDb)("160 the Time leader (Postgres)", () => {
  let db: Awaited<ReturnType<typeof timeDb>>;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-16T08:00:00Z") }); db = await timeDb(); }, 60_000);
  afterAll(() => { vi.useRealTimers(); return db?.t.drop(); });
  const logged = async (userId: string) => Number((await withTenant(db.app, T, (tx) => tx.execute(sql`select coalesce(sum(hours), 0) as h from time.entry
    where user_id = ${userId} and deleted_at is null and day >= '2026-10-01' and day < '2026-11-01'`)))[0].h);

  it("AC3 ranks every live hour of the month, drafts and agents' hours included, and names the leader on the Time tab", async () => {
    const maya = await db.as("maya");
    const { month, leaders } = await hoursLeaders(maya);
    expect(month).toBe("2026-10");
    expect(leaders.map((l) => l.hours)).toEqual([...leaders.map((l) => l.hours)].sort((a, b) => b - a));
    for (const l of leaders) expect(l.hours).toBeCloseTo(await logged(l.userId), 2);
    const part = (await timeOverview(maya, {})).leaders![0];
    const top = leaders[0];
    expect(part).toMatchObject({ group: "delivery.performance", leader: { tab: "Time", pin: { tool: "get_hours_leaders", args: {} },
      person: { name: top.name, note: `${top.hours} h logged this month${top.agentHours ? `, ${top.agentHours} h by agents for them` : ""}` } } });
    await withTenant(db.app, T, (tx) => tx.execute(sql`update time.entry set deleted_at = now() where id = (select id from time.entry where user_id = ${top.userId} and deleted_at is null and day >= '2026-10-01' limit 1)`));
    expect((await hoursLeaders(maya)).leaders.find((l) => l.userId === top.userId)!.hours).toBeCloseTo(await logged(top.userId), 2);
  });

  it("AC3 review round 1: Time's month is the one Shipped counts, the UTC month of Delivery's clock, pin included", async () => {
    const maya = await db.as("maya");
    expect((await hoursLeaders(maya)).month).toBe(await withTenant(db.app, T, (tx) => currentMonth(tx)));
    const [was] = await withTenant(db.app, T, (tx) => tx.execute(sql`select today::text as today from delivery.clock_pin`));
    await withTenant(db.app, T, (tx) => tx.execute(sql`insert into delivery.clock_pin (tenant_id, today) values (${T}, '2026-09-30') on conflict (tenant_id) do update set today = excluded.today`));
    try {
      expect((await hoursLeaders(maya)).month).toBe("2026-09");
      expect(await withTenant(db.app, T, (tx) => currentMonth(tx))).toBe("2026-09");
    } finally {
      await withTenant(db.app, T, (tx) => (was ? tx.execute(sql`update delivery.clock_pin set today = ${was.today as string}`) : tx.execute(sql`delete from delivery.clock_pin`)));
    }
  });

  it("AC4 counts only the people whose weeks the viewer may see", async () => {
    const nimal = await db.as("nimal");
    const seen = new Set((await withTenant(db.app, T, (tx) => weekTotals(tx, nimal, { year: 2026, week: 42 }))).map((p) => p.userId));
    const { leaders } = await hoursLeaders(nimal, {}, 100);
    expect(leaders.length).toBeGreaterThan(0);
    expect(leaders.every((l) => seen.has(l.userId))).toBe(true);
    expect(leaders.length).toBeLessThan((await hoursLeaders(await db.as("maya"), {}, 100)).leaders.length);
  });

  it("AC7 get_hours_leaders is a read tool for the Time tab's pin, with an optional month", async () => {
    const tool = manifest.mcpTools!.find((x) => x.name === "get_hours_leaders")!;
    expect(tool.readOnly).toBe(true);
    const run = tool.run as (viewer: unknown, input: unknown) => Promise<Awaited<ReturnType<typeof hoursLeaders>>>;
    const maya = await db.as("maya");
    expect((await run(maya, {})).leaders.length).toBeLessThanOrEqual(5);
    expect((await run(maya, { month: "2026-01" })).leaders).toEqual([]);
    expect(tool.input.safeParse({ month: "2026-13" }).success).toBe(false);
  });
});
