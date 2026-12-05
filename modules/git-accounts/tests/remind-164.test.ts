import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { hasDb } from "@amax/db/testdb";
import { EVENTS } from "../contracts";
import { remindCard } from "../server/remind";
import { peopleWithoutGitHub } from "../server/missing";
import { peopleDatabase } from "./people-164";

// 164 AC-6: Remind to connect, through chat's confirm, only for someone whose alert the sender sees.
describe.skipIf(!hasDb)("164 remind someone to connect GitHub (Postgres)", () => {
  let db: Awaited<ReturnType<typeof peopleDatabase>>;
  beforeAll(async () => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-16T08:00:00Z") }); db = await peopleDatabase(); }, 180_000);
  afterAll(() => { vi.useRealTimers(); return db?.drop(); });
  const idOf = async (who: string, name: string) => (await peopleWithoutGitHub(await db.as(who))).find((m) => m.name === name)!.personId;
  const remind = async (who: string, personId: string) => db.registry.call(await db.as(who), "remind_connect_github", { personId, message: "Please connect today" }, { source: "mcp" });

  it("AC6 a PM reminds someone on their project: the card names them, the event reaches them, and it is audited", async () => {
    const nimal = await db.as("nimal");
    const kasun = await idOf("nimal", "Kasun Dias");
    expect(await remindCard(nimal, { personId: kasun, message: "Please connect today" })).toMatchObject({ title: "Remind Kasun Dias to connect GitHub", look: { confirm: "Send reminder" } });
    expect(await remind("nimal", kasun)).toEqual({ reminded: "Kasun Dias" });
    const [event] = await db.tx((tx) => tx.execute(sql`select payload from core.event where name = ${EVENTS.remind}`));
    const [user] = await db.tx((tx) => tx.execute(sql`select id from auth.user where email = 'kasun@lumenlabs.test'`));
    expect(event.payload).toMatchObject({ userId: user.id, message: "Please connect today" });
    const audit = await db.tx((tx) => tx.execute(sql`select action from core.audit_event where action = 'git-accounts.github.remind'`));
    expect(audit).toHaveLength(1);
  });

  it.each([
    [undefined, "Connect GitHub so your commits and proposals are credited to you."],
    ["   ", "Connect GitHub so your commits and proposals are credited to you."],
    ["  Please connect today ", "Please connect today"],
  ])("AC6 the card shows the message that is sent (%j)", async (message, shown) => {
    const nimal = await db.as("nimal");
    const card = await remindCard(nimal, { personId: await idOf("nimal", "Kasun Dias"), message });
    expect(card.lines.find((l) => l.label === "Message")?.value).toBe(shown);
  });

  it.each([
    ["nimal", "Sarah Chen", "someone not on a project they manage", /isn't waiting on GitHub for you/],
    ["kasun", "Sarah Chen", "an Engineer", /permission|not allowed|forbidden/i],
  ])("AC6 %s can't remind %s (%s)", async (who, name, _why, error) => {
    await expect(remind(who, await idOf("maya", name))).rejects.toThrow(error);
  });
});
