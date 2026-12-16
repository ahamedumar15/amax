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

- [x] `T1` — The sync output from the mock: the push result counts the changes whose findings changed; the CI script and the plugin show `updated` from the change records only and findings on their own line, once per change whether the push was split or not (AC-3)
  Files: modules/delivery/server/push.ts, scripts/specclaw-sync-ci.mjs, plugins/amax/skills/sync-specclaw/SKILL.md, packages/testing/tests/specclaw-sync-ci.test.ts, modules/delivery/tests/findings-sync-211.test.ts
- [x] `T2` — A "back" refusal stores the change's findings like "released"; "stale" still doesn't; table test over released, back and stale (AC-1)
  Files: modules/delivery/server/push.ts, modules/delivery/tests/findings-sync-211.test.ts
  Depends: T1
- [x] `T3` — An unreadable `follow-ups.md` marks only its own change unreadable; the plugin bundle is rebuilt (AC-2)
  Files: modules/delivery/sync/review-findings.ts, plugins/amax/scripts/read-specclaw.mjs, modules/delivery/tests/review-findings-209.test.ts
- [x] `T4` — `release-engine-126` no longer depends on the real date, same checks (AC-4)
  Files: modules/delivery/tests/release-engine-126.test.ts
- [~] `T5` — Docs and the review loop at verify: the delivery README's sync paragraph; fix what the specclaw-review rounds find, with a test for each (all ACs)
  Files: modules/delivery/README.md, modules/delivery/, scripts/, plugins/amax/
  Depends: T1, T2, T3, T4

## Verify

Quality: 824 → 824 duplicated lines (lizard not_run)

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->
