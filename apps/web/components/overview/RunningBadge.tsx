import { PinButton } from "@amax/ui";
import type { RunningJob } from "../../lib/agent-activity";
import { whenLabel } from "../../lib/cron-label";

export const RUNNING_LISTED = 5;
const TIP = "running-jobs";

/**
 * 159 AC-6, AC-7: "N running" leads to the jobs it counts. The badge links to the Agent jobs card on Suggestions; on hover
 * or focus it lists the jobs that are on (title and next run, at most 5), the same list screen readers get as the
 * link's description. Its pin stays beside it as its own control. 157's states stay: none on shows no badge, and a
 * failed read says the count is unavailable.
 */
export function RunningBadge({ running }: { running: RunningJob[] | null }) {
  if (running === null) return <span className="chip">Running count unavailable</span>;
  if (running.length === 0) return null;
  const more = running.length - RUNNING_LISTED;
  return (
    <span className="run-badge pinnable">
      <a className="chip agent" href="/suggestions#agent-jobs" aria-describedby={TIP}>{running.length} running<span className="sr"> agent jobs: see which</span></a>
      <PinButton inline pin={{ label: "Agent jobs", tool: "list_agent_jobs", args: {} }} />
      <span className="run-tip" role="tooltip" id={TIP}>
        <b>Agent jobs on</b>
        <ul>{running.slice(0, RUNNING_LISTED).map((j, i) => <li key={i}>{j.title} · next {whenLabel(j.nextRunAt, j.timezone ?? "UTC")}</li>)}</ul>
        {more > 0 && <span>and {more} more</span>}
      </span>
    </span>
  );
}
