import { sql } from "drizzle-orm";
import type { Tx } from "@amax/db";

/**
 * "Today" for a tenant's date windows: its delivery.clock_pin row (a validated date; the visual tests
 * pin fixtures.md's Oct 16, 2026), else the real date. Per tenant, module data, no process env.
 */
export const clockOf = async (tx: Tx): Promise<Date> => {
  const [r] = await tx.execute(sql`select today::text as today from delivery.clock_pin`);
  return r ? new Date(`${r.today as string}T15:00:00Z`) : new Date();
};

export const monthStart = (d: Date, by = 0) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)).toISOString();

/** 160 review round 1: "this month" for both of the Overview's top-contributor tabs: the UTC calendar month of the clock. */
export const currentMonth = async (tx: Tx) => monthStart(await clockOf(tx)).slice(0, 7);
