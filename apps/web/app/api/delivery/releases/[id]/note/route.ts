import { getDb } from "../../../../../../lib/server";
import { installed } from "../../../../../../lib/registry";
import { getViewer } from "../../../../../../lib/viewer";

export const dynamic = "force-dynamic";

const STATUS = { not_found: 404, invalid: 400, conflict: 409 } as const;
const text = (status: number, body: string) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
const ascii = (name: string) => name.replace(/[^\x20-\x7e]|["\\]/g, "_");

// 158 AC-2: a release's PROD or UAT note as a Word download, for a signed-in viewer who can read the release. A release
// they can't read answers 404, like a missing one; an unknown env 400; a note that isn't offered yet 409 with the reason.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = getDb() ? await getViewer() : null;
  const file = installed.find((m) => m.id === "delivery")?.files?.releaseNote;
  if (!viewer || !file) return text(404, "Not found");
  const out = await file(viewer as never, { id: (await params).id, env: new URL(req.url).searchParams.get("env") ?? undefined });
  if ("refused" in out) return text(STATUS[out.refused], out.reason);
  return new Response(new Uint8Array(out.body), { headers: { "content-type": out.contentType, "cache-control": "no-store",
    "content-disposition": `attachment; filename="${ascii(out.filename)}"; filename*=UTF-8''${encodeURIComponent(out.filename)}` } });
}
