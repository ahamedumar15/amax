import { describe, expect, it } from "vitest";
import type { ActivityItem } from "@amax/core";
import type { Viewer } from "@amax/auth";
import { agentActivity, runningAgents } from "../lib/agent-activity";

const viewer = (role: string): Viewer => ({ tenantId: "t", userId: "u-maya", name: "Maya", email: "", assignments: [{ role: role as "Admin", legalEntityIds: null, departments: null }], actualRoles: [role as "Admin"], managedProjects: [], assignedProjects: [], reports: [] });
const admin = viewer("Admin");
const line = (id: string, agent: boolean, day: number): ActivityItem =>
  ({ id, at: `2026-10-${String(day).padStart(2, "0")}T09:00:00Z`, by: agent ? "Claude for Nimal" : "Ayesha", agent, text: id, detail: null, pin: { label: id, tool: "t", args: {} } });

describe("157 Agent activity on the Overview", () => {
  it("AC-9 lists only agent items, newest first, at most 10, even when people's lines outnumber them", async () => {
    const delivery = { id: "delivery", activity: async (_v: never, limit: number) => Array.from({ length: limit }, (_, i) => line(`p${i}`, false, 28 - (i % 20))).concat([line("a1", true, 2), line("a2", true, 3)]) };
    const time = { id: "time", activity: async () => Array.from({ length: 12 }, (_, i) => line(`t${i}`, true, 10 + i)) };
    const items = await agentActivity(admin, [delivery, time]);
    expect(items.every((i) => i.agent)).toBe(true);
    expect(items.map((i) => i.id)).toEqual(["t11", "t10", "t9", "t8", "t7", "t6", "t5", "t4", "t3", "t2"]);
  });

  it("AC-10 the running badge counts enabled agent jobs, and is 0 for a viewer who can't read them", async () => {
    const jobs = async () => [{ enabled: true }, { enabled: false }, { enabled: true }];
    expect(await runningAgents(admin, "suggestions:read", jobs)).toBe(2);
    expect(await runningAgents(viewer("Nobody"), "suggestions:read", jobs)).toBe(0);
  });

  it("AC-11 a failed agent-jobs read or a failed feed leaves an empty, working block", async () => {
    expect(await runningAgents(admin, "suggestions:read", async () => { throw new Error("scheduler down"); })).toBe(0);
    expect(await agentActivity(admin, [{ id: "time", activity: async () => { throw new Error("db down"); } }])).toEqual([]);
  });
});
