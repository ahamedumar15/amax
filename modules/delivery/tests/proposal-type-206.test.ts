import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { mcpTools } from "../mcp";
import { createProject, createRelease } from "../server/services";
import { pushSpecclaw } from "../server/push";
import { linkProjectRepo } from "../server/repo-sync";
import { getProject, getRelease, listEnvironments } from "../server/queries";
import { ReleaseBody } from "../ui/ReleasePage";
import { ProposalPage } from "../ui/ProposalPage";
import { OPEN, releaseDb } from "./release-db";
import { readSpecclaw } from "../sync/specclaw";
import { typeNotes } from "../sync/type-line";

/** A repo with one change whose header holds `header`; its Problem section has a Type line that must be ignored. */
function typedRepo(dir: string, header: string) {
  const root = mkdtempSync(join(tmpdir(), "amax-type-"));
  mkdirSync(join(root, ".specclaw/changes", dir), { recursive: true });
  writeFileSync(join(root, ".specclaw/changes", dir, "change.md"), `# ${dir} title\n\n**Change:** ${dir}${header ? ` · ${header}` : ""} · **Review:** change\n\n## Problem\n\n**Type:** fix\n`);
  return root;
}

describe("206 AC-2 the reader takes the type from the change's header", () => {
  it.each([
    ["**Type:** fix", "fix", null],
    ["**Type:** feature", "feature", null],
    ["**Type:** FIX", "fix", null],
    ["**Type:** `fix`", "fix", null],
    ["", "feature", null],
    ["**Type:** bug", "feature", "bug"],
  ])("AC-2 %j reads as %s", (header, type, unknown) => {
    const [r] = readSpecclaw({ dir: typedRepo("501-a", header), ref: "main@abc" });
    expect({ type: r.type, unknown: r.typeUnknown }).toEqual({ type, unknown });
    expect(typeNotes([r])).toEqual(unknown ? [`501-a: Type "${unknown}" isn't feature or fix, so it syncs as a feature`] : []);
  });
});

type Proposal = { key: string; type: string; typeSetByPerson: boolean };

describe.skipIf(!hasDb)("206 a proposal is a feature or a fix (Postgres)", () => {
  let db: Awaited<ReturnType<typeof releaseDb>>;
  const keys: Record<string, string> = {};
  const tool = (name: string) => mcpTools.find((t) => t.name === name)!;
  const run = <T,>(name: string, args: Record<string, unknown>) => tool(name).run(db.sahan as never, args as never, "mcp") as Promise<T>;
  const proposalPage = async (key: string) => renderToStaticMarkup((await ProposalPage({ viewer: db.sahan, proposalKey: key }))!);
  const releasePage = async (version: string) => {
    const [release, envs, p] = await Promise.all([getRelease(db.sahan, "RTK", version), listEnvironments(db.sahan, "RTK"), getProject(db.sahan, "RTK")]);
    return renderToStaticMarkup(createElement(ReleaseBody, { viewer: db.sahan, release: { ...release!, projectId: p!.project.id }, envs }));
  };
  beforeAll(async () => {
    db = await releaseDb();
    for (const k of ["feature", "fix"]) keys[k] = await db.proposal("RTK");
    await db.t.owner`update delivery.proposal set type = 'fix' where key = ${keys.fix}`;
    await createRelease(db.admin(), { ...OPEN, projectKey: "RTK", version: "v1.0.0", proposalKeys: [keys.feature, keys.fix] });
    await createProject(db.admin(), { key: "TYP", name: "Typed", client: "x", billing: "internal" });
    await linkProjectRepo(db.admin(), { projectKey: "TYP", repoUrl: "github.com/example/typ", defaultBranch: "main" });
  }, 180_000);
  afterAll(() => db?.t.drop());

  it("AC-1 a proposal is a feature unless something says otherwise, and the column takes only feature or fix", async () => {
    const [made] = await db.t.owner`select type, type_set_by_person from delivery.proposal where key = ${keys.feature}`;
    expect(made).toEqual({ type: "feature", type_set_by_person: false });
    await expect(db.t.owner`update delivery.proposal set type = 'bug' where key = ${keys.feature}`).rejects.toThrow(/check/);
  });

  let pushes = 0;
  const record = (dir: string, header: string) => readSpecclaw({ dir: typedRepo(dir, header), ref: "main@abc" })[0];
  const push = (records: unknown[]) => pushSpecclaw(db.sahan, { projectKey: "TYP", repoUrl: "github.com/example/typ", ref: "main",
    sha: `abc12${String(++pushes).padStart(2, "0")}`, committedAt: new Date(Date.now() + pushes * 1000).toISOString(), records: records as never, dryRun: false });
  const typeOf = async (key: string) => (await db.t.owner`select type from delivery.proposal where key = ${key}`)[0]?.type;

  it("AC-3 a push and sync_proposal carry the type; a change whose only difference is its type is synced", async () => {
    await push([record("601-crash", "**Type:** fix"), record("602-export", "")]);
    expect([await typeOf("TYP-601"), await typeOf("TYP-602")]).toEqual(["fix", "feature"]);
    const again = await push([record("601-crash", "**Type:** fix"), record("602-export", "**Type:** fix")]);
    expect(again).toMatchObject({ outcome: "applied", updated: 1, unchanged: 1 });
    expect(await typeOf("TYP-602")).toBe("fix");
    await run("sync_proposal", { projectKey: "TYP", projectName: "Typed", client: "x", key: "TYP-603", title: "A crash", phase: "planned", sourceRef: "603-crash",
      tasks: [], committedAt: new Date().toISOString(), type: "fix" });
    expect(await typeOf("TYP-603")).toBe("fix");
  });

  it("AC-4 a person changes the type in chat: confirmed on a card, audited with their name, and the proposal page says who", async () => {
    await push([record("604-sort", "**Type:** fix")]);
    const card = await tool("update_proposal").card!(db.sahan as never, { key: "TYP-604", type: "feature" } as never);
    expect(card).toMatchObject({ title: "Make TYP-604 a feature", lines: [{ label: "Type", value: "Fix → Feature · later syncs keep it" }] });
    await run("update_proposal", { key: "TYP-604", type: "feature" });
    const [row] = await db.t.owner`select type, type_set_by_person from delivery.proposal where key = 'TYP-604'`;
    expect(row).toEqual({ type: "feature", type_set_by_person: true });
    const [audit] = await db.t.owner`select actor, before, after from core.audit_event where action = 'delivery.proposal.update' and resource_id = (select id::text from delivery.proposal where key = 'TYP-604')`;
    expect(audit).toMatchObject({ actor: `user:${db.sahan.userId}`, before: { type: "fix" }, after: { type: "feature" } });
    expect(await proposalPage("TYP-604")).toMatch(/<dt>Type<\/dt><dd><b>Feature<\/b> <small class="muted">· set by [^<]*Sahan/);
  });

  it("AC-5 a type set in chat survives the next sync, whatever the Type line says", async () => {
    await push([record("604-sort", "**Type:** fix"), record("605-tidy", "")]);
    expect(await typeOf("TYP-604")).toBe("feature");
    await run("update_proposal", { key: "TYP-605", type: "fix" });
    await push([record("604-sort", "**Type:** fix"), record("605-tidy", "**Type:** feature")]);
    expect([await typeOf("TYP-604"), await typeOf("TYP-605")]).toEqual(["feature", "fix"]);
  });

  it("AC-7 the reads give the type, the release page tags fixes and the proposal page says where the type came from", async () => {
    expect(await run<Proposal>("get_proposal", { key: keys.fix })).toMatchObject({ type: "fix", typeSetByPerson: false });
    const listed = await run<Proposal[]>("list_proposals", { projectKey: "RTK" });
    expect(Object.fromEntries(listed.map((p) => [p.key, p.type]))).toMatchObject({ [keys.feature]: "feature", [keys.fix]: "fix" });
    const release = await releasePage("v1.0.0");
    const row = (key: string) => release.slice(release.indexOf(`<b>${key}</b>`), release.indexOf("</li>", release.indexOf(`<b>${key}</b>`)));
    expect(row(keys.fix)).toContain(`<span class="chip">Fix</span>`);
    expect(row(keys.feature)).not.toContain(">Fix<");
    const page = await proposalPage(keys.fix);
    expect(page).toMatch(/<dt>Type<\/dt><dd><b>Fix<\/b> <small class="muted">· the default for a proposal made by hand<\/small>/);
    expect(page).toContain(`data-ask="Make ${keys.fix} a feature"`);
  });
});
