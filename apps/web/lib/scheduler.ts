import { logError, schedulerStatus, type SchedulerStatus } from "@amax/core/server";
import { getDb } from "./server";

/** 207 AC-7: whether the scheduler is running, or null when that couldn't be read: the page then says nothing about it. */
export async function readScheduler(): Promise<SchedulerStatus | null> {
  const db = getDb();
  if (!db) return null;
  try {
    return await schedulerStatus(db);
  } catch (e) {
    logError("scheduler.status", e);
    return null;
  }
}
