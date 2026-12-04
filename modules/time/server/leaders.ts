import type { OverviewPanel } from "@amax/core";
import type { Viewer } from "@amax/auth";
import { logError } from "@amax/core/server";
import { monthLeaders } from "../contracts";
import { read } from "./read";
import { localToday } from "./rules";

/** 160 AC-3, AC-7: the hours leaders of a month (the viewer's current month by default), top 5; also get_hours_leaders. */
export const hoursLeaders = (v: Viewer, a: { month?: string } = {}, limit = 5) =>
  read(v, async (tx) => {
    const month = a.month ?? (await localToday(tx, v.userId)).slice(0, 7);
    return { month, leaders: await monthLeaders(tx, v, { month, limit }) };
  });

const note = (hours: number, agents: number) => `${hours} h logged this month${agents ? `, ${agents} h by agents for them` : ""}`;

/**
 * 160 AC-3, AC-5, AC-6: Time's tab on Delivery performance. It joins that card through `group` (Time never reads
 * Delivery's data, nor Delivery Time's); a failed read says so in the tab instead of failing the whole Time part.
 */
export async function hoursLeaderPanel(v: Viewer): Promise<OverviewPanel> {
  const pin = { label: "Hours leaders this month", tool: "get_hours_leaders", args: {} };
  const base = { kind: "leader" as const, key: "time.leader", group: "delivery.performance", title: "Top contributor", slot: "aside" as const, order: 99, pin };
  const leader = { tab: "Time", empty: "No hours logged this month", pin };
  try {
    const top = (await hoursLeaders(v, {}, 1)).leaders[0];
    return { ...base, leader: { ...leader, person: top ? { name: top.name, note: note(top.hours, top.agentHours) } : null } };
  } catch (e) {
    logError("overview time leader", e);
    return { ...base, leader: { ...leader, person: null, failed: true } };
  }
}
