# Chat says no up front when a run can't take an action

**Change:** 208-refused-run-actions-no-card · **Created:** 2026-12-15 · **Review:** change

## Problem

The open major from 207's review (SCRUM-59). Ask chat to retry a completed run and it still shows a confirm card; the
refusal comes only after the person confirms. 207 put the check in the tool's `card` hook, but chat ignores an error there
and falls back to a generic card. Only the `propose` hook stops a card, and `control_workflow_run` has none.

## Mock Delta

What changes on screen, and where to see it: [`208-refused-run-actions-no-card`](../../mock/index.html#208-refused-run-actions-no-card)

- **Chat:** asked for an action the run can't take, amax says why and shows no confirm card. Today's card is shown beside it
  for comparison. Cards for actions a run can take don't change.

## Acceptance Criteria

1. **AC-1** When chat proposes a `control_workflow_run` action that the run can't take, no confirm card is made, nothing is
   written, and the model is given the reason to pass on ("can't retry a completed run"). A table test goes through chat's
   own `proposeWrite`, not the tool's `card`, and covers at least: retry a completed, a running and a cancelled run; resume
   a running run; pause and cancel a completed run; and retry a stalled run not yet launched on Temporal. It fails on
   today's code.
2. **AC-2** A run id that doesn't exist, or belongs to another tenant, gets the same treatment: no card, a plain "not found"
   reason, and the chat turn carries on.
3. **AC-3** Actions a run can take still get 207's card, with its title, status, kept steps and scheduler note: retry a failed
   and a stalled Postgres run, pause and cancel a running one, resume a paused one.
4. **AC-4** The refusal rule stays the one `runRefusal` that the service uses. The service still checks it under the row lock, so
   a run that changes between the card and the confirm is refused as today.

**Out of scope:** other tools whose `card` can throw, and chat's fallback to a generic card when one does; the wording of a
refusal that comes after the confirm.

## Tasks

<!-- Added by plan, UI first, then backend, then integration, in tasks.md's task-line
     format: checkbox, `Tn`, em dash, title; then indented Files: and optional Depends: lines. -->

## Verify

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->
