import { SHOWN_LABEL } from "@amax/core";
import type { StalledJob } from "@amax/core/server";
import { PinButton } from "@amax/ui";
import { whenLabel } from "../../lib/cron-label";

/** 207 AC-6: module jobs (core.job) whose worker stopped; left out when there are none. */
export function StalledJobsCard({ jobs }: { jobs: StalledJob[] }) {
  if (!jobs.length) return null;
  return (
    <div className="card flush pinnable" style={{ marginTop: 28 }}>
      <div className="card-head"><h2>Stalled module jobs</h2><PinButton inline pin={{ label: "Stalled module jobs", tool: "list_stalled_jobs", args: {} }} /><span className="chip bad">{jobs.length}</span></div>
      <div className="scroll-x"><table className="tbl">
        <caption className="sr">Stalled module jobs</caption>
        <thead><tr><th>Job</th><th>Status</th><th className="num">Attempts</th><th>Last error</th><th>Due</th><th className="num"><span className="sr">Pin</span></th></tr></thead>
        <tbody>{jobs.map((j) => (
          <tr key={j.id} className="pinnable">
            <td data-label="Job"><b>{j.name}</b></td>
            <td data-label="Status"><span className="chip bad">{SHOWN_LABEL[j.status]}</span></td>
            <td data-label="Attempts" className="num">{j.attempts}</td>
            <td data-label="Last error">{j.lastError ?? <span className="muted">None recorded</span>}</td>
            <td data-label="Due">{whenLabel(j.dueAt, "UTC")} UTC</td>
            <td className="num"><PinButton pin={{ label: `${j.name} job`, tool: "list_stalled_jobs", args: { jobId: j.id } }} /></td>
          </tr>))}</tbody>
      </table></div>
    </div>
  );
}
