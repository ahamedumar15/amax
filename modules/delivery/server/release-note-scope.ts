import { sql } from "drizzle-orm";
import type { Tx } from "@amax/db";
import { withdrawnIn } from "./readiness";

// 205 (PRD v1.1 FR-01): what a note can say about where its records came from. Read in the note's own transaction.

export type Unattributed = { id: string; key: string; title: string };
export type SyncState = { synced: boolean; lastSyncAt: string | null };

/** AC-2: the project's verified proposals that sit in no release. Listed beside the note, never in it. */
export const unattributedOf = async (tx: Tx, projectId: unknown): Promise<Unattributed[]> =>
  (await tx.execute(sql`select id, key, title from delivery.proposal where project_id = ${projectId} and release_id is null and phase = 'verified'
    and not ${withdrawnIn("delivery.proposal")} order by key`)).map((p) => ({ id: p.id as string, key: p.key as string, title: p.title as string }));

/**
 * AC-3, AC-4: a project has a sync source when a repo is linked, an applied push came in, or a proposal carries a
 * synced commit (the file reader). The latest sync is the latest applied push, else the newest proposal commit time.
 */
export async function syncStateOf(tx: Tx, project: Record<string, unknown>): Promise<SyncState> {
  const [s] = await tx.execute(sql`select (select max(at) from delivery.sync_push where project_id = ${project.id} and outcome = 'applied') as pushed,
    (select max(synced_commit_at) from delivery.proposal where project_id = ${project.id}) as committed,
    exists (select 1 from delivery.proposal where project_id = ${project.id} and meta->>'sha' is not null) as has_sha`);
  const at = (s.pushed ?? s.committed) as string | Date | null;
  return { synced: Boolean(project.repo_url) || Boolean(s.has_sha) || at !== null, lastSyncAt: at ? new Date(at).toISOString() : null };
}

/** AC-4: synced, and the latest sync is before the release's latest live deployment. */
export const staleSync = (sync: SyncState, latestDeployment: string | undefined) =>
  Boolean(sync.synced && sync.lastSyncAt && latestDeployment && sync.lastSyncAt < latestDeployment);

/** The sync time as people read it, in the project's zone. */
export const syncTimeLabel = (zone: string, at: string) =>
  new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: zone });
