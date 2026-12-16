# Review findings sync: the open findings from 209's final pass

**Change:** 211-review-findings-sync-follow-ups · **Created:** 2026-12-16 · **Review:** change

## Problem

209's review stopped at the five-pass cap with one major and two minors open (SCRUM-61, part 1). The push stores a
change's findings when amax holds the proposal at a later phase, but only if the phase is Released, so the push and the
self-sync disagree. An unreadable `follow-ups.md` fails the whole sync. The preview counts one change as updated twice.
Also, `release-engine-126` now fails on every run, in CI too, because the test depends on today's date.

## Mock Delta

What changes on screen, and where to see it: [`211-review-findings-sync-follow-ups`](../../mock/index.html#211-review-findings-sync-follow-ups)

- **Sync output (CI log and the plugin's preview):** `updated` counts each change once, and a separate `findings` count
  says how many changes' findings change. No screen in the app changes.

## Acceptance Criteria

1. **AC-1** A push stores a change's findings when amax refuses its phase because amax already has it at a later phase
   ("back"), as it does for "released" and as the self-sync already does. A "stale" refusal (an older commit) still
   leaves them alone. A table test covers released, back and stale.
2. **AC-2** A `follow-ups.md` that can't be read (for example a folder with that name) marks only its own change
   unreadable, with the note naming `follow-ups.md`. Every other change still syncs.
3. **AC-3** The push result reports how many changes' findings changed. The CI script and the plugin show `updated`
   from the change records only, and findings as their own count. A change whose phase and findings both change counts
   once in each, in the preview and when applied, whether the push was split or not.
4. **AC-4** `release-engine-126` passes whatever the real date is, with the same checks: a release completed by a
   deployment before its target date reads "on time".

**Out of scope:** the release note's known issues (210) and anything else in 209's `follow-ups.md`.

## Tasks

<!-- Added by plan, UI first, then backend, then integration, in tasks.md's task-line
     format: checkbox, `Tn`, em dash, title; then indented Files: and optional Depends: lines. -->

## Verify

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->
