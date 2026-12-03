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
   focus and every 60 seconds while it is visible. It doesn't refresh while the tab is hidden.
2. **AC-2** (SCRUM-7) The Overview route shows a loading skeleton (`loading.tsx`) shaped like the tickets and
   panels while it loads.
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
   (`agent: true`), newest first, at most 10. Each item keeps its pin to its record.
10. **AC-10** (SCRUM-17, FR-7.3) The block's header shows an "N running" badge, where N is the number of agent jobs
    that are switched on (`list_agent_jobs`, `enabled: true`). The badge is hidden when N is 0, or when the viewer
    can't read agent jobs.
11. **AC-11** (SCRUM-17, FR-7.4) With no agent activity, the block says "No agent activity yet". The page still
    renders if the agent-jobs read fails.
12. **AC-12** End to end (`overview.spec.ts`), with the test clock pinned to the fixture dates:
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

<!-- Added by plan. -->

## Verify

<!-- Filled by verify. -->
