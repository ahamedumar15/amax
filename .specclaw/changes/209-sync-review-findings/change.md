# Review findings sync into amax, each stored once

**Change:** 209-sync-review-findings · **Created:** 2026-12-15 · **Review:** change

Size waiver: one feature end to end, granted by the product owner 2026-12-16. The findings table, the reader, every sync
path and chat close and reopen depend on each other; about 900 production lines against the plan (428d197a). The checker
counts from the stale `origin/main`, so it reports the whole stack.

## Problem

SCRUM-61, part 1 (PRD v1.1 FR-03). What a review found, and whether it was fixed, exists only in each change's repo files
(`review/round-<n>.json`, `follow-ups.md`). amax never sees it, so it can't say which defects a release still has. This
change syncs and stores the findings. 210 puts them in the release note.

## Mock Delta

What changes on screen, and where to see it: [`209-sync-review-findings`](../../mock/index.html#209-sync-review-findings)

- **Proposal page:** a "Review findings" card: open ones first, then resolved and closed, each with its reference,
  severity, text and rounds. With no review it says "Review not synced", or "Reviewed with ORB-060".
- **Chat:** closing and reopening a finding, each through a confirm card.

## Acceptance Criteria

1. **AC-1** A new table, `delivery.finding`, holds one row per proposal and fingerprint: a short reference on its proposal
   (`ORB-061-F2`, never reused), severity, class, text, file, first and last round, state (open, resolved, closed),
   resolved round, who closed it and why, and the sync commit. A fingerprint seen in rounds 1 to 3 is one row. The
   proposal records its review scope (change, module-end or covered-by) and when its review was last synced.
2. **AC-2** The file reader works out each finding's state, first match wins:
   1. Ticked `[x]` in `follow-ups.md`: resolved.
   2. Unticked in `follow-ups.md`: open.
   3. In the last round that ran: open.
   4. Otherwise: resolved, with the round it was first missing from.

   Rounds marked `not_run` or `skipped` don't count. A `follow-ups.md` line with no fingerprint gets a stable one from its
   text. 10 findings over 5 rounds, 7 gone by the last and 3 still in it, give 7 resolved and 3 open. A table test covers
   each rule.
3. **AC-3** Every sync path carries the findings: the push, the CI script, the rebuilt `amax:sync-specclaw` plugin, the repo
   import and `sync_proposal`. A change whose only difference is its findings is synced, not counted as unchanged. A push
   too large for one request is split by the sender, so no finding is dropped silently. A record from an older plugin,
   with no review data, leaves the stored findings alone.
   A released proposal's findings still update, so an issue fixed after the release can be resolved.
4. **AC-4** A sync never deletes a finding. One missing from a later sync that carries review files becomes resolved and keeps
   its history. If the review files themselves are gone, the stored findings stay as they are.
5. **AC-5** A person can close an open finding in chat with a reason, and reopen it. Without a reason amax asks for one. Both go
   through the confirm card, record who did it, and are audited. A closed finding stays closed when a later sync still
   reports it, while its last round is updated. Closing one that isn't open is refused before any card is made.
6. **AC-6** The proposal page shows the "Review findings" card, and every finding is pinnable. `list_findings` and
   `get_finding` return the same data, with the same access as the proposal. A change with no review files says "Review not
   synced", a change reviewed under another says "Reviewed with <key>", and a reviewed change with none says "No findings".
7. **AC-7** Only the first sentence or two of a finding is stored (at most 300 characters), never its scenario or a code excerpt.
   This text is for the team inside amax. It isn't customer wording.
8. **AC-8** The delivery README and the plugin's README and `SKILL.md` describe what is sent and the state rules.

**Out of scope:** the release note (210), findings from GitHub reviews, and editing a finding's severity or text.

**To confirm with the product owner** (the default is built unless they say otherwise):

1. **R2, closed here but still open in the repo.** Default: the person's close stands, as the ticket says.
2. **Ticked but still in the last round.** A fix made in a later change ticks the line without a new round (208 did this for
   207). Default: the tick wins.

## Tasks

- [x] `T1` — Findings on screen: migration 0034 adds `delivery.finding` (row-level security, unique per proposal and fingerprint, a reference number per proposal that is never reused) and the proposal's review scope, covering change and review sync time; `list_findings` and `get_finding` with the proposal's access; the proposal page's "Review findings" card with its three empty states, each finding pinned; a retention entry for who closed one (AC-1, AC-6, AC-7)
  Files: modules/delivery/db/migrations/0034_finding.sql, modules/delivery/server/findings.ts, modules/delivery/server/proposal-detail.ts, modules/delivery/ui/FindingsCard.tsx, modules/delivery/ui/ProposalPage.tsx, modules/delivery/ui/delivery.css, modules/delivery/mcp.ts, modules/delivery/pins.ts, modules/delivery/module.ts, modules/delivery/tests/findings-209.test.ts
- [x] `T2` — Reader: `review/round-<n>.json`, `follow-ups.md` and the header's Review line become one finding per fingerprint with its state by AC-2's four rules, and text cut to its first sentence or two (300 characters); live and archived changes alike; no review files gives no review data, never an empty list (AC-2, AC-4, AC-7)
  Files: modules/delivery/sync/review-findings.ts, modules/delivery/sync/specclaw.ts, modules/delivery/tests/review-findings-209.test.ts
- [x] `T3` — Every sync path stores them: one write shared by the push, the repo import and `sync_proposal`; a change that differs only in its findings is synced; a released proposal's findings still update though the rest of it doesn't, and an older commit's never do; a person's close is kept; missing becomes resolved, nothing is deleted. When a push is too large, the CI script and plugin send the changes first and the findings after, in batches, so withdrawal of gone folders still works; the plugin is rebuilt (AC-1, AC-3, AC-4, AC-5)
  Files: modules/delivery/server/findings-sync.ts, modules/delivery/server/push.ts, modules/delivery/server/services.ts, modules/delivery/sync/import.ts, modules/delivery/mcp.ts, scripts/specclaw-sync-ci.mjs, plugins/amax/scripts/src/read-specclaw.ts, plugins/amax/scripts/read-specclaw.mjs, modules/delivery/tests/findings-sync-209.test.ts, packages/testing/tests/specclaw-sync-ci.test.ts
  Depends: T1, T2
- [x] `T4` — Chat: `close_finding` (reason required) and `reopen_finding`, for people who can manage the project's releases, audited with the state before and after; a `propose` check refuses one that can't be closed or reopened before any card, tested through chat's `proposeWrite` (208); the card's "Ask to close" and "Ask to reopen" (AC-5)
  Files: modules/delivery/server/finding-state.ts, modules/delivery/mcp.ts, modules/delivery/ui/FindingsCard.tsx, modules/delivery/tests/finding-state-209.test.ts
  Depends: T1
- [x] `T5` — Integration and docs: a signed-in e2e of the card and a close in chat; a trial read of this repo's own reviews, checked against its files; the delivery README, the plugin README and `SKILL.md`; the 209 mock section against the built screen and the deployed mock copy (AC-6, AC-8)
  Files: apps/web/tests/e2e/findings.spec.ts, modules/delivery/README.md, plugins/amax/README.md, plugins/amax/skills/sync-specclaw/SKILL.md, .specclaw/mock/index.html
  Depends: T3, T4
- [ ] `T6` — Review loop fixes at verify: fix what the specclaw-review rounds find, with a test for each (all ACs)
  Files: modules/delivery/, plugins/amax/, scripts/
  Depends: T5

## Verify

Quality: 836 → 824 duplicated lines (lizard not_run)

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->
