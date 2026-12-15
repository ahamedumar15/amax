import type { SchedulerStatus } from "@amax/core/server";
import { PinButton } from "@amax/ui";
import { whenLabel } from "../../lib/cron-label";

/** 207 AC-7: says when no tick has started for 10 minutes; nothing while the scheduler runs or its state couldn't be read. */
export function SchedulerNotice({ status }: { status: SchedulerStatus | null }) {
  if (!status || status.running) return null;
  return (
    <div className="card pinnable scheduler-notice" role="status">
      <p><b>Scheduler not running.</b> {status.lastTickAt ? `The last tick was at ${whenLabel(status.lastTickAt, "UTC")} UTC.` : "No tick has been recorded yet."} Scheduled jobs and waiting runs won&apos;t move until it is back.</p>
      <PinButton inline pin={{ label: "Scheduler status", tool: "get_scheduler_status", args: {} }} />
    </div>
  );
}
