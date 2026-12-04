import { describe, expect, it } from "vitest";
import { resolvePins } from "@amax/chat";
import type { Registry } from "@amax/mcp";

const ID = "6f1c9a52-3d0e-4b7a-9a51-0c2b8e7d4f10";
const note = (projectName: string, version: string) => ({ release: { id: ID, projectKey: "ORB", projectName, version }, env: "PROD", offered: true,
  reason: null, download: `/api/delivery/releases/${ID}/note?env=prod`, filename: "x.docx", fields: null });
const saved = { label: "PROD release note · Orbit Notes v0.12.0", tool: "get_release_note", args: { releaseId: ID, env: "prod" } };

// 161: a release note's pin names its release by id (059), and chat reads a saved note pin again with every argument it
// was saved with, env included, because the pin already carries releaseId.
describe("161 a release note pin resolves by its release id", { timeout: 30_000 }, () => {
  const withRead = async (read: unknown) => {
    const { toolRegistry } = await import("../lib/server");
    const tool = toolRegistry().all.find((t) => t.name === "get_release_note")!;
    const calls: unknown[] = [];
    const registry = { toolsFor: () => [tool], call: async (_v: unknown, _n: string, args: unknown) => (calls.push(args), read) } as unknown as Registry;
    const [r] = await resolvePins(registry, { userId: "u" } as never, [saved]);
    return { tool, pin: r.pin, calls };
  };

  it("AC1 get_release_note declares a record pin spec on releaseId", async () => {
    const { tool } = await withRead(note("Orbit Notes", "v0.12.0"));
    expect(tool.pin).toMatchObject({ id: "releaseId" });
  });

  it.each([
    ["unchanged", note("Orbit Notes", "v0.12.0"), "PROD release note · Orbit Notes v0.12.0"],
    ["after the project was renamed", note("Orbit Notebooks", "v0.12.0"), "PROD release note · Orbit Notebooks v0.12.0"],
  ])("AC2 %s: read again with releaseId and env, and labelled from the note", async (_n, read, label) => {
    const { pin, calls } = await withRead(read);
    expect(calls).toEqual([{ releaseId: ID, env: "prod" }]);
    expect(pin).toMatchObject({ label, tool: "get_release_note", args: { releaseId: ID, env: "prod" } });
    expect(pin.unavailable).toBeFalsy();
  });

  it("AC2 a pin whose release is gone keeps its arguments and isn't relabelled", async () => {
    const { pin } = await withRead(null);
    expect(pin).toMatchObject({ label: saved.label, args: { releaseId: ID, env: "prod" } });
  });
});
