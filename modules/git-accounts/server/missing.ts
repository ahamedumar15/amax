import { githubUserIds } from "@amax/auth/git-identity";
import { can, type Viewer } from "@amax/auth";
import { listAllocations, monthOf } from "@amax/allocations/contracts";
import { listProjectRefs, managedProjectIds } from "@amax/delivery/contracts";
import { listPeople, type PersonRef } from "@amax/hr/contracts";
import type { Tx } from "@amax/db";
import { EVERYONE, read, REMIND } from "./context";

export type Missing = { personId: string; userId: string; name: string; employeeNo: string; joinedOn: string | null; projects: string[] };

/** 164 AC-4: the people whose GitHub state the viewer answers for: everyone for an Admin, else, for a PM, those allocated this month to a project they manage. */
async function answersFor(tx: Tx, v: Viewer): Promise<{ ids: string[] | null; projects: Map<string, string[]> }> {
  if (can(v, EVERYONE)) return { ids: null, projects: new Map() };
  if (!can(v, REMIND)) return { ids: [], projects: new Map() };
  const managed = await managedProjectIds(tx, v.userId);
  if (!managed.length) return { ids: [], projects: new Map() };
  const month = monthOf(new Date().toISOString());
  const { rows } = await listAllocations(tx, v, { from: month, to: month, projectIds: managed });
  const names = new Map((await listProjectRefs(tx)).map((p) => [p.id, p.name]));
  const projects = new Map<string, string[]>();
  for (const r of rows) if (r.projectId && !projects.get(r.personId)?.includes(names.get(r.projectId)!)) projects.set(r.personId, [...(projects.get(r.personId) ?? []), names.get(r.projectId)!]);
  return { ids: [...projects.keys()], projects };
}

const byLongest = (a: PersonRef, b: PersonRef) => (a.joinedOn ?? "9999").localeCompare(b.joinedOn ?? "9999") || a.name.localeCompare(b.name);

/** 164 AC-4, AC-5: active people with an account and no GitHub login, other than the viewer, longest-joined first. */
export async function missingFor(tx: Tx, v: Viewer): Promise<Missing[]> {
  const { ids, projects } = await answersFor(tx, v);
  if (ids && !ids.length) return [];
  const linked = await githubUserIds(tx);
  const people = await listPeople(tx, v, { status: ["active"], ...(ids ? { ids } : {}) });
  return people.filter((p): p is PersonRef & { userId: string } => !!p.userId && p.userId !== v.userId && !linked.has(p.userId)).sort(byLongest)
    .map((p) => ({ personId: p.id, userId: p.userId, name: p.name, employeeNo: p.employeeNo, joinedOn: p.joinedOn, projects: projects.get(p.id) ?? [] }));
}

export const peopleWithoutGitHub = (v: Viewer) => read(v, (tx) => missingFor(tx, v));
