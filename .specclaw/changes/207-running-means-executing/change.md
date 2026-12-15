# Overview: "running" means a run is executing, and stuck runs are flagged

**Change:** 207-running-means-executing · **Created:** 2026-12-15 · **Review:** change

## Problem

SCRUM-59 (PRD v1.1 "Release Notes and Agent Run Monitoring": FR-10, FR-11, FR-14.1, 14.2, 14.4). The Overview's
"N running" badge (159) counts agent schedules that are switched on, not runs. A run whose worker died stays "running"
until a later tick takes its lease back, and nothing flags it or says that the tick itself has stopped.

Three facts in today's code shape this change:

- `control_workflow_run` retries only `failed` runs, so a stalled run (still stored as `running`) can be cancelled but not
  retried.
- A run that wakes from a sleep or a wait keeps the status `sleeping` or `waiting` while its next steps execute. Its lease,
  not its status, says that it is executing.
- The time of the last tick isn't recorded anywhere.

## Mock Delta

What changes on screen, and where to see it: [`207-running-means-executing`](../../mock/index.html#207-running-means-executing)

- **Overview, Agent activity:** the badge counts runs that are executing and lists them (title, start, acting for). A
  stalled count shows beside it in the problem tone. With nothing executing or stalled there is no badge. A line that came
  from a run links to it.
- **Overview and Settings › Workflows:** a "Scheduler not running" notice when no tick has run for 10 minutes.
- **Settings › Workflows, Runs:** stalled runs come first, and every status has its plain label. A stalled run offers
  "Ask to retry" and "Ask to cancel". A "Stalled module jobs" card appears only when there are any.
- **Suggestions, Agent jobs:** "N jobs on" replaces "N of M on".

## Acceptance Criteria

1. **AC-1** One shared function derives the status shown on screen, at read time, and changes no stored data. For runs:
   - Queued: a Temporal run with no `launched_at`.
   - Running: `running`, or `sleeping` or `waiting` while its lease is held.
   - Waiting: `waiting` or `sleeping` with no lease.
   - Paused, Completed, Failed, Cancelled: the status of that name.
   - Stalled: AC-2, which wins over Queued, Running and Waiting.

   For `core.job` rows: Queued (`pending` and due), Completed (`done`), Failed (`failed`) and Stalled (AC-2). A table test
   covers every row, and the Runs card shows these labels.
2. **AC-2** A `running`, `sleeping` or `waiting` run is Stalled when its `locked_until` is more than 10 minutes past,
   unless it was launched on Temporal, where the lease is only a tick's claim and Temporal tracks the worker. So is a
   `running` Postgres-engine run with no lease whose `wake_at` is more than 10 minutes past, because no worker has picked
   it up. A `core.job` row is Stalled when its lease has expired and its `run_at` is more than 10 minutes past. The
   10 minutes is one constant, also used by AC-7. Tests cover just under and just over the threshold.
3. **AC-3** The Overview badge counts the runs shown as Running. Its list gives each run's title, start time and who it acts
   for, at most 5, then "and N more". With 4 schedules on and no run executing there is no badge. After a run ends, the
   next page load has no badge. 157's "Running count unavailable" state stays.
4. **AC-4** With stalled runs, "N stalled" shows in the problem tone, beside "N running" or alone, with the same kind of
   list. Both counts come from one query that uses the `run_due` index, checked with `explain` in a test.
5. **AC-5** The badge needs only today's agent-jobs read permission. For a viewer with `workflows:admin`, each listed run
   links to its row on Settings › Workflows (`#run-<id>`). Other viewers see the same list without links. The badge's pin
   resolves through a read tool to the runs it counts.
6. **AC-6** Settings › Workflows lists stalled runs first, then the latest 50. Every running or stalled run is on the page
   however old it is, so the badge's links always land. Stalled `core.job` rows show in a "Stalled module jobs" card (name,
   attempts, last error, due time), each pinned through a new read tool, `list_stalled_jobs` (`workflows:admin`).
   `list_workflow_runs` and `get_workflow_run` return the shown status, and `list_workflow_runs` filters by `stalled`.
7. **AC-7** Each tick records its time when it starts. When the last one is more than 10 minutes old, or none was ever
   recorded, "Scheduler not running" shows with the last tick's time on Settings › Workflows, and on the Overview for
   viewers with `workflows:admin`. Both that check and AC-2 run when the page or tool reads, so they work with every worker
   and the tick stopped.
8. **AC-8** `control_workflow_run` retries a stalled Postgres-engine run as well as a failed one, through the pending-action
   confirm, and the audit line records that it was stalled. Completed steps aren't run again. Retrying a run that is
   really executing is refused. A worker that comes back after the retry can't write to the run (its lease token is gone).
   Cancelling a stalled run works as today. When the scheduler isn't running, the answer says that the retried run starts
   once it is back.
9. **AC-9** `delivery.activity` gains a nullable `run_id`, set when the line is written inside a workflow run. Such a line on
   the Agent activity card links to its run for viewers with `workflows:admin`. Other lines have no link. The card keeps its 10 newest lines,
   newest first.
10. **AC-10** The Agent jobs card on Suggestions shows "N jobs on".
11. **AC-11** No page gains a control that writes: pause, resume, cancel and retry stay in chat (rule 1). Every new row, card and
    badge is pinnable (rule 2). The notice and the problem tone don't rely on colour alone.
12. **AC-12** An integration test starts a run, drops its worker mid-step, moves the clock past the threshold and sees Running become
    Stalled, then retries it to completion. The 157 and 159 tests are updated where the badge's meaning changed, and the
    Overview e2e covers the badge empty, running and stalled.

**Out of scope:** run detail pages, run duration and the full module job list (SCRUM-62), filters (SCRUM-65), developer-machine
sessions (Q1), and worker health for runs already launched on Temporal, which Temporal tracks itself.

**To confirm with the product owner** (the default is built unless they say otherwise):

1. **Time to Stalled.** The ticket asks for Stalled "within 10 minutes" of a worker being killed, and also for a threshold of 10
   minutes past the lease. A lease lasts 5 minutes, so a killed worker's run shows Stalled up to 15 minutes after the
   kill. Default: 10 minutes past the lease, as Q5 says.
2. **Who gets links.** Default: only `workflows:admin` viewers, because others would reach a 404 (AC-5).
3. **Activity links.** No current writer of activity lines was found to run inside a workflow run, so no live line will have
   a link until one does. Default: build the link now, as the ticket asks, and cover it with tests.

## Tasks

- [x] `T1` — Derived status and the Runs card: one pure function gives a run's or a `core.job` row's shown status and label, with the 10-minute constant; the run views return it; Settings › Workflows shows the labels, stalled runs first, then every running run and the latest 50, each row with a `#run-<id>` anchor, "Ask to retry" and "Ask to cancel" on stalled ones; the run tools return the shown status and `list_workflow_runs` filters by `stalled` (AC-1, AC-2, AC-6, AC-11)
  Files: packages/workflows/src/shown-status.ts, packages/workflows/src/views.ts, packages/workflows/src/index.ts, packages/workflows/src/server.ts, apps/web/components/workflows/RunsCard.tsx, apps/web/app/(app)/settings/workflows/page.tsx, apps/web/lib/admin/workflows.ts, packages/workflows/tests/shown-status-207.test.ts, apps/web/tests/admin/workflows-207.test.ts
- [x] `T2` — Overview badge: "N running" and "N stalled" with their lists (title, start, acting for, at most 5), from one read that uses `run_due`; links only for `workflows:admin`; a read tool with today's agent-jobs permission, `list_running_agents`, behind the pin; the Agent jobs card says "N jobs on"; the 157 and 159 tests updated (AC-3, AC-4, AC-5, AC-10, AC-11)
  Files: packages/workflows/src/views.ts, packages/agents/src/runs.ts, packages/agents/src/server.ts, packages/agents/src/mcp.ts, apps/web/lib/agent-activity.ts, apps/web/components/overview/RunningBadge.tsx, apps/web/components/overview/ActivityFeed.tsx, apps/web/components/agents/AgentJobsCard.tsx, apps/web/app/(app)/page.tsx, apps/web/app/(app)/overview.css, apps/web/tests/overview-running-207.test.ts, apps/web/tests/overview-agent-activity-157.test.ts, apps/web/tests/overview-running-jobs-159.test.ts
  Depends: T1
- [x] `T3` — Scheduler and stalled jobs: migration 0034 adds a one-row tick record, written when a tick starts; "Scheduler not running" with the last tick's time on Settings › Workflows, and on the Overview for `workflows:admin`, pinned through a read tool `get_scheduler_status`; the "Stalled module jobs" card and its `list_stalled_jobs` tool (AC-2, AC-6, AC-7, AC-11)
  Files: packages/db/migrations/0034_scheduler_tick.sql, packages/core/src/jobs.ts, packages/core/src/scheduler-status.ts, packages/core/src/server.ts, apps/web/app/api/jobs/tick/route.ts, apps/web/lib/admin/workflows.ts, apps/web/components/workflows/SchedulerNotice.tsx, apps/web/components/workflows/StalledJobsCard.tsx, apps/web/app/(app)/settings/workflows/page.tsx, apps/web/app/(app)/page.tsx, packages/core/tests/scheduler-status-207.test.ts, apps/web/tests/admin/workflows-207.test.ts
  Depends: T1, T2
- [x] `T4` — Retry a stalled run: `control_workflow_run` accepts a stalled Postgres-engine run, checked under the row lock, refuses one that is really executing, audits that it was stalled, keeps completed steps, and its answer says when the scheduler isn't running (AC-8)
  Files: packages/workflows/src/control.ts, apps/web/lib/admin/workflows.ts, packages/workflows/tests/stalled-207.test.ts, apps/web/tests/admin/workflows-207.test.ts
  Depends: T1, T3
- [x] `T5` — Activity lines link to their run: a step's run id is carried in an async context, `recordActivity` stores it in the new nullable `delivery.activity.run_id`, `ActivityItem` carries it, and the card links it for `workflows:admin` (AC-9). No demo fixture line has a run: a module can't write `workflows.run`, so its link would lead nowhere; tests cover the link instead
  Files: modules/delivery/db/migrations/0033_activity_run.sql, packages/core/src/run-context.ts, packages/core/src/server.ts, packages/core/src/module.ts, packages/workflows/src/execute.ts, modules/delivery/server/activity.ts, apps/web/components/overview/ActivityFeed.tsx, modules/delivery/tests/activity-run-207.test.ts
  Depends: T2
- [x] `T6` — Integration, E2E and docs: a run whose worker is dropped mid-step goes Running, then Stalled, then is retried to completion; the Overview e2e covers the badge empty, running and stalled; the workflows README describes Stalled, the threshold and the tick record; check the 207 mock section against the built screens (AC-12, AC-11)
  Files: packages/workflows/tests/stalled-207.test.ts, apps/web/tests/e2e/overview.spec.ts, packages/workflows/README.md, .specclaw/mock/index.html
  Depends: T2, T3, T4, T5
- [ ] `T7` — Review loop fixes at verify: fix what the specclaw-review rounds find, with a test for each (all ACs)
  Files: packages/, modules/delivery/, apps/web/
  Depends: T6

## Verify

Quality: 811 → 811 duplicated lines (repo-wide; none in this change's new code, so no refactor). Function complexity: not_run.

<!-- Filled by verify. -->
