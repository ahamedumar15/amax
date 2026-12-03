import { z } from "zod";
import type { Viewer } from "@amax/auth";
import { unsuccessfulDeployment } from "../contracts";
import { getRelease, listEnvironments, type ReleaseRef } from "./queries";
import { dayLabel } from "./release-status";

// 158: a release note for PROD or UAT, filled from the release. One reading for the page's control, the
// get_release_note tool and the download route, so all three give the same answer (AGENTS.md rule 3).

export const NOTE_ENVS = ["prod", "uat"] as const;
export const NoteEnv = z.enum(NOTE_ENVS);
export type NoteEnv = z.infer<typeof NoteEnv>;
export const NOTE_LABEL: Record<NoteEnv, string> = { prod: "PROD", uat: "UAT" };

type Release = NonNullable<Awaited<ReturnType<typeof getRelease>>>;
type Deployment = Pick<Release["history"][number], "environment" | "status" | "at" | "voidedAt" | "recordedBy">;
type Env = { name: string; isProd: boolean };

const isUat = (environment: string) => environment.trim().toLowerCase() === "uat";
const live = (d: Deployment) => !d.voidedAt && !unsuccessfulDeployment(d.status);

/** The live deployments a note lists, newest first: to a Prod environment for PROD, to UAT for UAT. */
export function noteDeployments<D extends Deployment>(history: D[], envs: Env[], env: NoteEnv): D[] {
  const prod = new Set(envs.filter((e) => e.isProd).map((e) => e.name));
  return history.filter((d) => live(d) && (env === "prod" ? prod.has(d.environment) : isUat(d.environment)));
}

/** Why a note isn't offered (AC-4), or null when it is: PROD needs a completed release, UAT a UAT deployment (Q7). */
export function noteRefusal(r: { status: string | null; history: Deployment[] }, envs: Env[], env: NoteEnv): string | null {
  if (env === "prod") return r.status === "completed" ? null : "A PROD release note is offered once the release is completed.";
  return noteDeployments(r.history, envs, "uat").length ? null : "A UAT release note is offered once the release is deployed to UAT.";
}

export const releaseNoteHref = (releaseId: string, env: NoteEnv) => `/api/delivery/releases/${releaseId}/note?env=${env}`;
export const noteFilename = (projectName: string, version: string, env: NoteEnv) => `${projectName}_${NOTE_LABEL[env]} Release Note_${version}.docx`;

const day = (iso: string) => dayLabel(iso.slice(0, 10)) ?? "";

/** The template's fields (AC-3). What amax doesn't hold (URLs, issue types, known issues) has no field: it stays blank (B2). */
export function noteFields(viewer: Viewer, r: Release, envs: Env[], env: NoteEnv, today: string) {
  const deployments = noteDeployments(r.history, envs, env);
  const date = env === "prod" ? dayLabel(r.completedDay) ?? "" : deployments[0] ? day(deployments[0].at) : "";
  return {
    project: r.projectName, version: r.version, env: NOTE_LABEL[env], date, preparedBy: viewer.name, preparedOn: dayLabel(today) ?? today,
    features: r.proposals.filter((p) => p.included).map((p, i) => ({ n: String(i + 1), key: p.key, title: p.title, phase: p.phase.replace(/^./, (c) => c.toUpperCase()) })),
    deployments: deployments.map((d) => ({ environment: d.environment, date: day(d.at), by: d.recordedBy })),
  };
}
export type NoteFields = ReturnType<typeof noteFields>;

/** The note for a release the viewer can read, or null when there's none to read (missing or not visible). */
export async function releaseNoteOf(viewer: Viewer, ref: ReleaseRef, env: NoteEnv, today = new Date().toISOString().slice(0, 10)) {
  const r = await getRelease(viewer, ref.projectKey, ref.version, ref.releaseId);
  if (!r) return null;
  const envs = await listEnvironments(viewer, r.projectKey);
  const reason = noteRefusal(r, envs, env);
  const release = { id: r.id, projectKey: r.projectKey, projectName: r.projectName, version: r.version };
  return { release, env: NOTE_LABEL[env], offered: reason === null, reason, fields: reason === null ? noteFields(viewer, r, envs, env, today) : null,
    download: reason === null ? releaseNoteHref(r.id, env) : null, filename: noteFilename(r.projectName, r.version, env) };
}
