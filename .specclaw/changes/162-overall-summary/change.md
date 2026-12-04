# Overall summary on the Overview: grouped rows and recently completed releases

**Change:** 162-overall-summary · **Created:** 2026-12-04 · **Review:** change

## Problem

The PFR "Amax Overview Page Improvements" (SCRUM-12; FR-5.1, 5.6) asks for the Overview's "Waiting on you" card to
become an overall summary. Its rows should be grouped by kind, and it should list the releases that recently
completed, each with an Export action that downloads 158's release note. Today the card mixes decisions, timesheets and
nudges in one list, and shows no completed releases.

Assumed for Q3, open with the product owner: the card is called "Overall summary", the PFR's own wording.

Out of scope: one row per person for timesheet approvals (SCRUM-14) and GitHub alerts for other people (SCRUM-15).
Those later changes fill the Approvals and Alerts groups this change adds.

## Mock Delta

What changes on screen, and where to see it: [`162-overall-summary`](../../mock/index.html#162-overall-summary)

- The card's heading is "Overall summary".
- Rows sit under group headings, in this order: Decisions, Approvals, Alerts, Recently completed releases.
- Up to five completed releases, newest first: project and version, the day it completed, who released it, and an
  Export button.
- Only decisions and approvals have a checkbox for Approve selected.

## Acceptance Criteria

1. **AC-1** **Heading.** The card that leads the Overview is headed "Overall summary". It keeps its place, its
   card pin and "Approve selected".
2. **AC-2** **Groups.** `OverviewWaiting` gets a `group` (`decision`, `approval`, `alert`, `release`). Rows show under
   the group headings Decisions, Approvals, Alerts and Recently completed releases, in that order. Each heading is a
   row header for its group, read as such by screen readers.
   - Rollbacks, proposals to approve and agent suggestions are decisions.
   - Timesheets waiting for the viewer's approval are approvals.
   - Nudges (`snoozeDays`, such as "Connect your GitHub account") are alerts.
   - A group with no rows isn't shown. With no rows at all, the card says "Nothing is waiting on you".
3. **AC-3** **Recently completed releases.** The five releases most recently completed (by completed day, then
   completion time), on active projects the viewer can read. Each row shows:
   - project and version;
   - the completed day;
   - who released it: whoever recorded the completing Prod deployment, a person or an agent acting for one.

   Each row is pinned to `get_release`. The group's pin reads `list_releases` with `status: "completed"`.
4. **AC-4** **Export.** Each release row has an Export link. It downloads the PROD `.docx` release note through 158's
   route, the same file as the release page's "PROD .docx". Its accessible name is "Export PROD release note for
   <project> <version>". It is a read: nothing is written and chat isn't opened. A release whose PROD note isn't
   offered shows no Export.
5. **AC-5** **Selection.** Only decision and approval rows have a checkbox. "Select all" and "Approve selected" cover
   only those rows. Releases and alerts are never sent in bulk.
6. **AC-6** **How many.** Decisions, approvals and alerts together keep the current limit of 6 rows, with the "Oldest 6
   of N" line. Completed releases are listed separately, at most 5, and don't count toward that limit.
7. **AC-7** **Accessibility.** axe finds no WCAG 2.2 AA violations on the Overview in the light or dark theme. Export,
   the group rows and the checkboxes all work from the keyboard.

## Tasks

## Verify
