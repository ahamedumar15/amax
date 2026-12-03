# Overview shows live hours, submitted hours and agent activity, without Ready to invoice

**Change:** 157-overview-live-insight · **Created:** 2026-12-03 · **Review:** change

## Problem

The product owner's PFR "Amax Overview Page Improvements" (v0.1, 2 Dec 2026) asks for four changes to the Overview
page, tracked as SCRUM-7, 8, 9 and 17:

- The Hours and Proposals cards don't update until the page is reloaded.
- Ready to invoice isn't wanted on the Overview for now.
- Hours logged counts draft entries and has no hover detail.
- Recent activity mixes people's actions with the agents' and shows no sign of which agents are at work.

The rest of the PFR comes later: SCRUM-13 is 158, and SCRUM-10, 11, 12, 14, 15 and 16 are a later change.

## Mock Delta

What changes on screen, and where to see it: [`157-overview-live-insight`](../../mock/index.html#157-overview-live-insight)

- **Tickets:** two cards, Hours this week and Proposals in flight. Ready to invoice is gone.
- **Hours logged:** counts submitted and approved weeks only. Each point shows its week and total on hover or
  keyboard focus.
- **Recent activity** becomes **Agent activity:** the last 10 things amax's agents did, with an "N running" badge
  and an empty state.

## Acceptance Criteria

1. **AC-1** (SCRUM-7, FR-1.5) The Overview page refreshes its data, without a full reload, when the window regains
   focus and every 60 seconds while it is visible. It doesn't refresh while the tab is hidden, or while a filter change or
   an earlier refresh is still loading. (Amended in verify: a refresh started mid-load aborted the filter's navigation,
   so on a slow server the filter never landed.)
2. **AC-2** (SCRUM-7) While the Overview loads, the page shows its heading and a loading skeleton shaped like the
   tickets and panels. (Amended in build: a Suspense fallback in the page, not `loading.tsx`. A `loading.tsx` in
   `app/(app)/` would also show this skeleton on every module page.)
3. **AC-3** (SCRUM-7, FR-1.1 to 1.4) Hours this week still sums the viewer's entries for the current Monday-to-Sunday
   week, and Proposals in flight still shows the building and verified split. This is unchanged and covered by the
   existing tests.
4. **AC-4** (SCRUM-8, FR-2.1, 2.2) The Overview shows no Ready to invoice card and no other mention of it, and the
   tickets row lays out two cards without a gap.
   - The finance module no longer registers its `overview` hook.
   - `modules/finance/server/overview.ts` and its unit test stay, with a comment saying why the hook isn't
     registered, so switching the card back on is a one-line change.
5. **AC-5** (SCRUM-9, FR-3.1) Hours logged counts only entries whose week is `submitted` or `approved`, both for the
   whole team and when filtered to one project. Unit test: a draft week's hours are left out.
6. **AC-6** (SCRUM-9, Q2 default) The "Logged by agents" series stays.
7. **AC-7** (SCRUM-9, FR-3.3) Each point on Hours logged can be reached with the keyboard. On hover or focus it shows
   the week and its total hours, and screen readers read the same text.
8. **AC-8** (SCRUM-9, FR-3.2) Changing the weeks or project filter still updates the chart without a full reload.
9. **AC-9** (SCRUM-17, FR-7.1, 7.2) The activity block is headed "Agent activity". It lists only items an agent did
   (`agent: true`), newest first, at most 10. Each item keeps its pin to its record. Each module leaves out people's
   lines in its own read (`activity(..., { agentOnly: true })`), so a busy module's people lines can't push its agent
   lines off the card. The card's pin opens the same list (`list_activity` with `agentOnly`). (Review round 1.)
10. **AC-10** (SCRUM-17, FR-7.3) The block's header shows an "N running" badge, where N is the number of agent jobs
    that are switched on (`list_agent_jobs`, `enabled: true`). The badge is hidden when N is 0, or when the viewer
    can't read agent jobs. If the jobs can't be read, it says "Running count unavailable" instead of hiding.
11. **AC-11** (SCRUM-17, FR-7.4) With no agent activity, the block says "No agent activity yet". A feed that fails
    is named ("Couldn't load agent activity from Delivery."), never shown as no activity. A viewer who can read no
    activity feed doesn't get the block. The page still renders if any of these reads fail. (Review round 1.)
12. **AC-12** End to end (`overview.spec.ts`). (Amended in build: no clock pin. The server reads the real date and none
    of these checks depend on which week is current; the existing tests already handle "this week" with patterns.)
    - the tickets are exactly Hours this week and Proposals in flight;
    - Agent activity shows only agent items;
    - a Hours logged point shows its tooltip on keyboard focus.
13. **AC-13** The `068-overview-dashboard` mock section and the deployed mock copy stay balanced; CI's mock checks
    pass.

Out of scope: the export (158), the Shipped and Time tabs, Overall summary, per-person approvals, GitHub alerts and
the category pie. Those are SCRUM-10, 11, 12, 14, 15 and 16.

Product owner to confirm: "N running" counts agent jobs that are switched on. amax keeps no record of runs in
progress, so it can't count only the jobs running at this moment.

## Tasks

- [x] `T1` — Hide Ready to invoice: unregister finance's overview hook, keep its code and test with a comment, two-card tickets row (AC-4)
  Files: modules/finance/module.ts, modules/finance/server/overview.ts, apps/web/components/overview/StatTickets.tsx, apps/web/app/(app)/overview.css
- [x] `T2` — Agent activity: agent items only, newest 10, ask each module for enough items to fill 10 after filtering; "N running" badge from enabled agent jobs (hidden at 0, when unreadable, or when the read fails); "No agent activity yet" empty state; the card always renders for a signed-in viewer (AC-9, AC-10, AC-11)
  Files: apps/web/lib/agent-activity.ts, apps/web/app/(app)/page.tsx, apps/web/components/overview/ActivityFeed.tsx, packages/core/src/module.ts, modules/delivery/server/activity.ts, modules/delivery/mcp.ts, apps/web/tests/overview-agent-activity-157.test.ts, modules/delivery/tests/activity-agent-only-157.test.ts
- [x] `T3` — Hours logged tooltip: a focusable point per week (tabIndex, aria-label "Week N: X h (agents A, people P)"), shown on hover and focus, respecting reduced motion and both themes (AC-7, AC-8)
  Files: apps/web/components/overview/ChartPoints.tsx, apps/web/components/overview/SeriesChart.tsx, apps/web/app/(app)/overview.css, apps/web/tests/overview-chart-points-157.test.ts
- [~] `T4` — Live refresh and loading: a client OverviewRefresh that calls router.refresh() on window focus and every 60 s while the page is visible, paused when it's hidden; a Suspense fallback skeleton shaped like the tickets and panels (AC-1, AC-2, AC-3)
  Files: apps/web/components/overview/OverviewRefresh.tsx, apps/web/components/overview/PanelFilters.tsx, apps/web/components/overview/OverviewSkeleton.tsx, apps/web/app/(app)/page.tsx, apps/web/app/(app)/overview.css, apps/web/tests/overview-refresh-157.test.ts, apps/web/tests/overview-refresh-busy-157.test.ts
- [x] `T5` — Submitted hours only: weeklyHours keeps only weeks with status submitted or approved, for every caller (review round 5 removed the opt-in option), so the Overview trend and get_hours_trend (the chart's pin) match; the agent series stays (AC-5, AC-6)
  Files: modules/time/contracts.ts, modules/time/server/overview.ts, modules/time/tests/overview.test.ts
- [x] `T6` — End to end and mock: overview.spec.ts expects two tickets, agent-only activity and a keyboard-focus tooltip (no clock pin, see AC-12); confirm the mock and its deployed copy match (AC-12, AC-13)
  Files: apps/web/tests/e2e/overview.spec.ts, .specclaw/mock/index.html, apps/mock/public/mock/index.html
  Depends: T1, T2, T3, T4, T5

No new tables or personal-data columns, so no retention entries are needed. No cross-module writes.

## Verify

<!-- Filled by verify. -->

Quality: 872 → 872 duplicated lines (none in this change's files; the repo-wide duplicates were left alone).

Build notes (2026-12-03, Windows host, dev Postgres):

- Unit: the 157 web tests (5) pass; time 53 files, 257 tests, pass (run serially); finance overview test passes.
- Typecheck: web and time are clean. Module standard: ok. The graph check flags only the deliberately broken
  boundary fixture `packages/testing/boundaries/r7-provider-sdk`.
- E2E against the dev server: the Agent activity test (008 AC-4, 157 AC-9) passes with axe clean. The 068 test
  timed out waiting for the tickets: on this dev server `gatherOverview` takes 44 s or more (agent activity 1.6 s, job
  count 2.7 s). 157 doesn't change gatherOverview. It needs a run in CI or the Linux replica.
