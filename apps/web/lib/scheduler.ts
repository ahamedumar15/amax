import { logError, schedulerStatus, type SchedulerStatus } from "@amax/core/server";
import type { Db } from "@amax/db";

/** The scheduler's status, or "unavailable" when it couldn't be read: a failed check never looks like a running scheduler. */
export type SchedulerState = SchedulerStatus | "unavailable";

export async function readScheduler(db: Db | null | undefined): Promise<SchedulerState> {
  if (!db) return "unavailable";
  try {
    return await schedulerStatus(db);
  } catch (e) {
    logError("scheduler.status", e);
    return "unavailable";
  }
}

/**
 * 207 AC-8: what the confirm card and the answer say about the scheduler, or null when there is nothing to say. Only a
 * retried or resumed Postgres-engine run waits for a tick: Temporal's own worker moves its runs.
 */
export function schedulerNote(action: string, engine: string, state: SchedulerState): string | null {
  if (engine !== "postgres" || (action !== "retry" && action !== "resume")) return null;
  if (state === "unavailable") return "Couldn't check whether the scheduler is running. The run moves only while it is.";
  return state.running ? null : "The scheduler isn't running, so the run moves once it is back.";
}
