import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import type { Viewer } from "@amax/auth";
import { chatSuggestions } from "../chat-suggestions";
import { proposalDb } from "./proposal-db";

const offered = async (v: Viewer, route: string, params: Record<string, string> = {}) => {
  const out: string[] = [];
  for (const s of chatSuggestions.filter((x) => x.routes.includes(route))) if (!s.when || (await s.when(v as never, params))) out.push(`${s.label} · ${s.prompt}`);
  return out;
};

describe.skipIf(!hasDb)("156 what chat suggests on the Releases pages (Postgres)", () => {
  let db: Awaited<ReturnType<typeof proposalDb>>;
  beforeAll(async () => { db = await proposalDb(); }, 120_000);
  afterAll(() => db?.t.drop());

  it("AC2 AC3 AC4 a PM gets Create a release and the off-track question on both pages", async () => {
    const maya = await db.as("maya");
    expect(await offered(maya, "p/:key/releases", { key: "FLT" })).toEqual(["Create a release · Create a release for this project", "Which releases are off track? · Which releases are off track?"]);
    expect(await offered(maya, "releases")).toEqual(["Create a release · Create a release for ", "Which releases are off track? · Which releases are off track?"]);
  });

  it("AC6 an engineer gets only the off-track question", async () => {
    const kasun = await db.as("kasun");
    expect(await offered(kasun, "p/:key/releases", { key: "FLT" })).toEqual(["Which releases are off track? · Which releases are off track?"]);
    expect(await offered(kasun, "releases")).toEqual(["Which releases are off track? · Which releases are off track?"]);
  });
});
