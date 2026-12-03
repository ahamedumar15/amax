import type { ActivityItem } from "@amax/core";
import { can, type Viewer } from "@amax/auth";
import { logError } from "@amax/core/server";

export const AGENT_ACTIVITY_LIMIT = 10;
const PER_MODULE = 30;

type Feed = { id: string; activity?: (viewer: never, limit: number) => Promise<ActivityItem[]> };
type Job = { enabled: boolean };

// 157 AC-9 (SCRUM-17): only what agents did, newest first. Each module is asked for more than the limit, so people's
// lines filtered out here can't leave the card short. A module whose feed fails is left out and logged (008 AC-4).
export async function agentActivity(viewer: Viewer, modules: readonly Feed[], limit = AGENT_ACTIVITY_LIMIT): Promise<ActivityItem[]> {
  const feeds = modules.filter((m) => m.activity && can(viewer, `${m.id}:read`));
  const lines = await Promise.all(feeds.map((m) => m.activity!(viewer as never, PER_MODULE).catch((e: unknown) => (logError(`overview.activity ${m.id}`, e), []))));
  return lines.flat().filter((i) => i.agent).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

// 157 AC-10, AC-11: the "N running" badge counts the agent jobs switched on. A viewer who can't read them, or a failed
// read, gets 0, which hides the badge rather than breaking the page.
export async function runningAgents(viewer: Viewer, permission: string, jobs: (v: Viewer) => Promise<Job[]>): Promise<number> {
  if (!can(viewer, permission)) return 0;
  try {
    return (await jobs(viewer)).filter((j) => j.enabled).length;
  } catch (e) {
    logError("overview.agent-jobs", e);
    return 0;
  }
}
