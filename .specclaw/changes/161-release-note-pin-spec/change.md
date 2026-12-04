# A release note's pin names its release by id

**Change:** 161-release-note-pin-spec · **Created:** 2026-12-04 · **Review:** covered-by 162-overall-summary

## Problem

159 lets chat offer a release note's pin (`get_release_note` with `releaseId` and `env`). But `get_release_note` has no
pin spec, so the 059 rule that every pin names its record by id fails. `apps/web/tests/pin-refs.test.ts` fails at HEAD,
and CI will fail on this stack. 158 had left the spec out on purpose: a spec would move a pin made by project key and
version onto `{ releaseId }` alone, which drops `env`. Every note pin today comes from 159's `noteOffers`, which always
carries `releaseId`, and chat keeps all of a pin's arguments when its id field is already set.

## Mock Delta

No screen changes. This change gets no mock section.

## Acceptance Criteria

1. **AC-1** `get_release_note` declares a record pin spec on `releaseId`. Its label is the note's own label, for
   example "PROD release note · Orbit Notes v0.12.0", and it reads `null` when there is no release. `pin-refs.test.ts`
   passes.
2. **AC-2** A note pin saved with `releaseId` and `env` resolves again with both arguments. It is relabelled if the
   project or version was renamed, and `env` is never dropped. A pin for a release that no longer exists becomes
   "No longer available".
3. **AC-3** 159's chip still offers the same note pin, and the 158 and 159 tests that cover the note and its offers
   still pass (`release-note-offers-159`, `pin-offers-all-159`).

## Tasks

- [x] `T1` — `get_release_note` gets a record pin spec on `releaseId` (`pinOf.note`, labelled like the note's own pin); a saved note pin resolves again with `env` and is relabelled after a rename; a missing release reads as no longer available; `pin-refs` and the 158 and 159 note tests pass (AC-1, AC-2, AC-3)
  Files: modules/delivery/mcp.ts, modules/delivery/pins.ts, apps/web/tests/release-note-pin-161.test.ts, modules/delivery/tests/release-note-158.test.ts, packages/chat/tests/pin-args-158.test.ts

## Verify

Quality: 872 → 872 duplicated lines (no refactor needed)
