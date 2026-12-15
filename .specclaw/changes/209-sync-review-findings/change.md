# Review findings sync into amax, each stored once

**Change:** 209-sync-review-findings · **Created:** 2026-12-15 · **Review:** change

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

<!-- Added by plan, UI first, then backend, then integration, in tasks.md's task-line
     format: checkbox, `Tn`, em dash, title; then indented Files: and optional Depends: lines. -->

## Verify

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->
