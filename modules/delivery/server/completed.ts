import { sql } from "drizzle-orm";
import type { Viewer } from "@amax/auth";
import { read } from "./queries";
import { namesFor } from "./who";
import { noteRefusal, releaseNoteHref } from "./release-note";

export type CompletedRelease = { id: string; projectName: string; version: string; day: string; by: string; agent: boolean; download: string | null };

/**
 * 162 AC-3: the releases most recently completed on active projects, newest first (the completed day, then the moment
 * it completed). `by` is whoever recorded the completing deployment, a person or an agent acting for one. AC-4:
 * `download` is the PROD release note when 158's rule offers it (a completed Prod release), else null.
 */
export const recentlyCompleted = (v: Viewer, limit = 5) =>
  read(v, async (tx) => {
    const rows = await tx.execute(sql`select r.id, r.version, r.category, coalesce(r.completed_day, r.completed_at::date)::text as day, p.name as project_name, d.recorded_by
      from delivery.release r join delivery.project p on p.id = r.project_id left join delivery.deployment d on d.id = r.completing_deployment_id
      where r.status = 'completed' and p.status = 'active' and coalesce(r.completed_day, r.completed_at::date) is not null
      order by day desc, r.completed_at desc nulls last, r.id limit ${limit}`);
    const named = await namesFor(tx, rows.map((r) => (r.recorded_by as string | null) ?? ""));
    return rows.map((r): CompletedRelease => {
      const recorded = (r.recorded_by as string | null) ?? null;
      const offered = noteRefusal({ status: "completed", category: (r.category as string | null) ?? null, history: [] }, [], "prod") === null;
      return { id: r.id as string, projectName: r.project_name as string, version: r.version as string, day: r.day as string,
        by: recorded ? named(recorded).replace(/^agent:/, "") : "Delivery", agent: Boolean(recorded?.startsWith("agent:")),
        download: offered ? releaseNoteHref(r.id as string, "prod") : null };
    });
  });
