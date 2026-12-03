import { readFile } from "node:fs/promises";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import { z } from "zod";
import type { Viewer } from "@amax/auth";
import type { ModuleFile } from "@amax/core";
import { defineService, ForbiddenError } from "@amax/core/server";
import { ctxFor } from "./context";
import { NoteEnv, releaseNoteOf, type NoteFields } from "./release-note";

// 158 AC-1: the PROD and UAT templates as shared, with docxtemplater tags in place of the sample text.
const TEMPLATES: Record<NoteEnv, URL> = {
  prod: new URL("../templates/release-note-prod.docx", import.meta.url),
  uat: new URL("../templates/release-note-uat.docx", import.meta.url),
};
export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** AC-3: the filled note. docxtemplater escapes every value as text, so a title can't break the XML or add tags. */
export async function renderNote(env: NoteEnv, fields: NoteFields): Promise<Uint8Array> {
  const doc = new Docxtemplater(new PizZip(await readFile(TEMPLATES[env])), { paragraphLoop: true, linebreaks: true, nullGetter: () => "" });
  doc.render(fields);
  return doc.getZip().generate({ type: "uint8array", compression: "DEFLATE" });
}

/** AC-6: an audited read. Keyless, so it never takes a write's idempotency key. */
export const exportReleaseNote = defineService({
  name: "delivery.release.note.exported",
  action: "delivery:read",
  resource: "delivery.release",
  keyless: true,
  input: z.object({ releaseId: z.uuid(), env: NoteEnv }),
  async run(_tx, input) {
    return { result: null, resourceId: input.releaseId, after: { env: input.env } };
  },
});

const notFound: ModuleFile = { refused: "not_found", reason: "Not found" };

/** AC-2: the download behind /api/delivery/releases/:id/note. A release the viewer can't read answers like a missing one. */
export async function releaseNoteFile(viewer: Viewer, args: Record<string, string | undefined>): Promise<ModuleFile> {
  const env = NoteEnv.safeParse(args.env);
  if (!env.success) return { refused: "invalid", reason: "env must be prod or uat" };
  if (!z.uuid().safeParse(args.id).success) return notFound;
  const note = await releaseNoteOf(viewer, { releaseId: args.id }, env.data).catch((e) => {
    if (e instanceof ForbiddenError) return null;
    throw e;
  });
  if (!note) return notFound;
  if (!note.fields) return { refused: "conflict", reason: note.reason ?? "This release note isn't offered." };
  const body = await renderNote(env.data, note.fields);
  await exportReleaseNote(ctxFor(viewer, "ui"), { releaseId: note.release.id, env: env.data });
  return { filename: note.filename, contentType: DOCX, body };
}
