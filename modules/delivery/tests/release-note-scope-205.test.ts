import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PizZip from "pizzip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { mcpTools } from "../mcp";
import { createProject, createRelease, recordDeployment } from "../server/services";
import { getProject, getRelease, listEnvironments } from "../server/queries";
import { releaseNoteFile } from "../server/release-note-file";
import { releaseScopeOf } from "../server/release-note";
import { ReleaseBody } from "../ui/ReleasePage";
import { OPEN, releaseDb } from "./release-db";

type Note = { offered: boolean; unattributed: { key: string }[]; synced: boolean; staleSync: boolean; lastSync: string | null; fields: { sources: { id: string; key: string; sha: string | null }[] } };
const words = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" ");

describe.skipIf(!hasDb)("205 a release note lists exactly its release, in a template with no blank fields (Postgres)", () => {
  let db: Awaited<ReturnType<typeof releaseDb>>;
  const keys: Record<string, string> = {};
  const tool = (name: string) => mcpTools.find((t) => t.name === name)!;
  const note = (project: string, version: string, env: string) => tool("get_release_note").run(db.sahan as never, { projectKey: project, version, env } as never, "mcp") as Promise<Note>;
  const docx = async (project: string, version: string, env: string) => {
    const out = await releaseNoteFile(db.sahan, { id: (await getRelease(db.sahan, project, version))!.id, env });
    if ("refused" in out) throw new Error(out.reason);
    return new PizZip(out.body).file("word/document.xml")!.asText();
  };
  const page = async (project: string, version: string) => {
    const [release, envs, p] = await Promise.all([getRelease(db.sahan, project, version), listEnvironments(db.sahan, project), getProject(db.sahan, project)]);
    return renderToStaticMarkup(createElement(ReleaseBody, { viewer: db.sahan, release: { ...release!, projectId: p!.project.id }, envs, scope: await releaseScopeOf(db.sahan, release!) }));
  };
  const ship = async (project: string, version: string, proposalKeys: string[]) => {
    await createRelease(db.admin(), { ...OPEN, category: "prod", projectKey: project, version, proposalKeys });
    for (const environment of ["UAT", "Prod"]) await recordDeployment(db.admin(), { projectKey: project, version, environment });
  };
  beforeAll(async () => {
    db = await releaseDb();
    for (const k of ["one", "two", "gone", "loose", "loosegone"]) keys[k] = await db.proposal("RTK");
    await db.t.owner`update delivery.project set repo_url = 'github.com/example/rtk' where key = 'RTK'`;
    await db.t.owner`update delivery.proposal set meta = meta || '{"sha":"abc1234"}', synced_commit_at = '2026-01-01T00:00:00Z' where key = ${keys.two}`;
    await ship("RTK", "v1.0.0", [keys.one]);
    await ship("RTK", "v2.0.0", [keys.two, keys.gone]);
    await db.t.owner`update delivery.proposal set withdrawn_at = now(), withdraw_reason = 'dropped' where key = any(${[keys.gone, keys.loosegone]})`;
    await tool("upsert_environment").run(db.sahan as never, { projectKey: "RTK", name: "Prod", url: "https://rtk.example.test" } as never, "mcp");
    await createProject(db.admin(), { key: "NSY", name: "Not synced", client: "x", billing: "internal" });
    await ship("NSY", "v1.0.0", [await db.proposal("NSY")]);
  }, 180_000);
  afterAll(() => db?.t.drop());

  it("AC-1 release 2's note holds none of release 1's proposals, and no withdrawn one", async () => {
    const text = words(await docx("RTK", "v2.0.0", "prod"));
    expect(text).toContain(keys.two);
    expect(text).not.toContain(keys.one);
    expect(text).not.toContain(keys.gone);
    expect(words(await docx("RTK", "v1.0.0", "prod"))).toContain(keys.one);
  });

  it("AC-2 a verified proposal in no release is listed on the page and in chat, never in the note", async () => {
    expect((await note("RTK", "v2.0.0", "prod")).unattributed.map((p) => p.key)).toEqual([keys.loose]);
    expect(await page("RTK", "v2.0.0")).toMatch(new RegExp(`Verified, not in any release[\\s\\S]*${keys.loose}`));
    expect(words(await docx("RTK", "v2.0.0", "prod"))).not.toContain(keys.loose);
  });

  it("AC-3 a project with no sync gets one line, not blank tables", async () => {
    const text = words(await docx("NSY", "v1.0.0", "prod"));
    expect(text).toContain("No development records are synced for this project.");
    expect(text).not.toContain("Reference");
    expect((await note("NSY", "v1.0.0", "prod")).synced).toBe(false);
    expect(await page("NSY", "v1.0.0")).toContain("No development records are synced for this project");
  });

  it("AC-4 a sync older than the latest deployment warns with the sync time; a later one doesn't", async () => {
    const stale = await note("RTK", "v2.0.0", "prod");
    expect(stale).toMatchObject({ staleSync: true, lastSync: expect.stringContaining("2026") });
    expect(await page("RTK", "v2.0.0")).toContain(`Synced before the last deployment: the latest sync was ${stale.lastSync}`);
    await db.t.owner`update delivery.proposal set synced_commit_at = '2099-01-01T00:00:00Z' where key = ${keys.two}`;
    expect((await note("RTK", "v2.0.0", "prod")).staleSync).toBe(false);
    await db.t.owner`update delivery.proposal set synced_commit_at = '2026-01-01T00:00:00Z' where key = ${keys.two}`;
  });

  it.each(["prod", "uat"])("AC-5 the %s note has no Reviewed row, issue type, priority, patch notes, tag or blank cell", async (env) => {
    const xml = await docx("RTK", "v2.0.0", env);
    expect(words(xml)).not.toMatch(/Reviewed|Issue type|Priority|Patch notes|URL:|\{[#/^]?\w+\}/);
    expect(words(xml)).toContain("Proposals in this release: 1");
    expect(words(xml)).toContain("Not recorded");
    for (const [cell] of xml.matchAll(/<w:tc>.*?<\/w:tc>/g)) expect(cell).toMatch(/<w:t[ >][^<]+</);
  });

  it("AC-6 the URL section shows a URL set in chat and is left out without one; a bad URL is refused", async () => {
    expect(words(await docx("RTK", "v2.0.0", "prod"))).toMatch(/Environment URL .*https:\/\/rtk\.example\.test/);
    expect(words(await docx("RTK", "v2.0.0", "uat"))).not.toContain("Environment URL");
    expect((await listEnvironments(db.sahan, "RTK")).find((e) => e.name === "Prod")!.url).toBe("https://rtk.example.test");
    await expect(tool("upsert_environment").run(db.sahan as never, { projectKey: "RTK", name: "UAT", url: "ftp://x" } as never, "mcp")).rejects.toThrow();
  });

  it("AC-7 PROD and UAT list the same proposals and only their own deployments and URL", async () => {
    const [prod, uat] = [words(await docx("RTK", "v2.0.0", "prod")), words(await docx("RTK", "v2.0.0", "uat"))];
    expect(prod).toMatch(/Pipeline run Prod /);
    expect(prod).not.toMatch(/Pipeline run .*UAT/);
    expect(uat).toMatch(/Pipeline run UAT /);
    expect(uat).not.toMatch(/Pipeline run .*Prod|rtk\.example/);
    for (const text of [prod, uat]) expect(text).toContain(keys.two);
  });

  it("AC-8 the audit line lists the proposals and their sync commits, as get_release_note does", async () => {
    await docx("RTK", "v2.0.0", "prod");
    const [row] = await db.t.owner`select after from core.audit_event where action = 'delivery.release.note.exported' order by seq desc limit 1`;
    const sources = (await note("RTK", "v2.0.0", "prod")).fields.sources;
    expect(sources).toEqual([{ id: expect.any(String), key: keys.two, sha: "abc1234" }]);
    expect((row.after as { proposals: unknown }).proposals).toEqual(sources);
  });
});
