import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "@amax/db/testdb";
import { recordTick } from "@amax/core/server";
import type { RunView } from "@amax/workflows/server";
import { RunsCard } from "../../components/workflows/RunsCard";
import { StalledJobsCard } from "../../components/workflows/StalledJobsCard";
import { adminDb, T } from "./fixture";

describe.skipIf(!hasDb)("207 runs on Settings › Workflows and their tools", () => {
  let db: Awaited<ReturnType<typeof adminDb>>;
  let id: string;
  beforeAll(async () => {
    db = await adminDb();
    id = await db.engine.start(T, "core.audit-check", null, { startedBy: "test" });
    await db.t.owner`update workflows.run set locked_until = now() - interval '11 minutes', lease = gen_random_uuid() where id = ${id}`;
    await db.t.owner`insert into core.job (tenant_id, name, locked_until, run_at) values (${T}, 'notifications.digest', now() - interval '1 minute', now() - interval '20 minutes')`;
  });
  afterAll(() => db?.t.drop());
  const call = async <R,>(name: string, args: object = {}, who: "maya" | "nimal" = "maya") => (await db.registry.call(await db.as(who), name, args, { source: "mcp" })) as R;

  it("AC-1, AC-6 tools return the shown status and filter by it; the card labels it and offers retry and cancel in chat", async () => {
    const runs = await call<RunView[]>("list_workflow_runs", { status: "stalled" });
    expect(runs.map((r) => [r.id, r.shown])).toEqual([[id, "stalled"]]);
    expect(await call("list_workflow_runs", { status: "running" })).toEqual([]);
    expect((await call<RunView>("get_workflow_run", { runId: id })).shown).toBe("stalled");
    const html = renderToStaticMarkup(createElement(RunsCard, { runs }));
    expect(html).toContain(`id="run-${id}"`);
    expect(html).toMatch(/<span class="chip bad">Stalled<\/span><small>No worker since /);
    expect([...html.matchAll(/data-ask="(\w+)/g)].map((m) => m[1])).toEqual(["Retry", "Cancel"]);
    expect(renderToStaticMarkup(createElement(RunsCard, { runs: runs.map((r) => ({ ...r, engine: "temporal" })) }))).not.toContain("Ask to retry");
  });

  it("AC-6 stalled module jobs are listed, each pinned to itself, and the card is left out when there are none", async () => {
    const jobs = await call<{ id: string; name: string }[]>("list_stalled_jobs");
    expect(jobs.map((j) => j.name)).toEqual(["notifications.digest"]);
    expect(await call("list_stalled_jobs", { jobId: jobs[0].id })).toEqual(jobs);
    expect(renderToStaticMarkup(createElement(StalledJobsCard, { jobs: jobs as never }))).toContain(jobs[0].id);
    expect(renderToStaticMarkup(createElement(StalledJobsCard, { jobs: [] }))).toBe("");
  });

  it("AC-5, AC-7 the new tools are for workflow admins only", async () => {
    for (const name of ["get_scheduler_status", "list_stalled_jobs"]) await expect(call(name, {}, "nimal"), name).rejects.toThrow(/forbidden/);
  });

  it("AC-8 the confirm card and the answer say a retried run waits for a stopped scheduler", async () => {
    const tool = db.registry.all.find((t) => t.name === "control_workflow_run")!;
    const card = async () => tool.card!((await db.as("maya")) as never, { runId: id, action: "retry" } as never);
    expect(await card()).toMatchObject({ title: "Retry the stalled Audit chain check run", look: { done: expect.stringContaining("The scheduler isn't running") } });
    await recordTick(db.app);
    expect((await card()).look?.done).not.toContain("scheduler");
    await db.t.owner`update core.scheduler_tick set ticked_at = now() - interval '11 minutes'`;
    expect(await call("control_workflow_run", { runId: id, action: "retry" })).toMatchObject({ note: expect.stringContaining("scheduler isn't running") });
    expect((await call<RunView>("get_workflow_run", { runId: id })).shown).toBe("running");
  });
});
