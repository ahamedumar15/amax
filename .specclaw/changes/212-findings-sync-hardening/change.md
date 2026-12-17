# Review findings sync: the rest of 209's and 211's follow-ups

**Change:** 212-findings-sync-hardening · **Created:** 2026-12-17 · **Review:** change

## Problem

The review loops of 209 and 211 left open follow-ups that are still true in the code. One is a security issue: `close_finding` and `reopen_finding` tell whether a finding ref exists on a project the person can't act on. The others make the sync's output wrong. CI drops skip warnings that only a findings batch reports. A change whose review scope moved, with no finding changed, is counted as "findings". A findings batch writes the whole record again and lists unchanged changes a second time on the Repo sync card. The self-sync counts findings as `updated`, unlike the push. And one change with more than 1 MB of findings goes out over the limit the split exists for. 211's pre-existing major (duplicate numbers in a findings batch) was checked and is a false positive, so it is not here.

## Mock Delta

What changes on screen, and where to see it: [`212-findings-sync-hardening`](../../mock/index.html#212-findings-sync-hardening)

- **Repo sync card:** a split push's findings batch is one row that says only "findings on N changes", not "0 created · 0 updated · 2 unchanged".
- **CI log:** a skip only the findings batch reports is warned; a change too large to send has a note.
- **Chat:** asking to close a finding on a project you don't manage gets the same answer as a finding that doesn't exist.

## Acceptance Criteria

1. **AC-1** `close_finding` and `reopen_finding` give the same refusal, word for word, for a finding ref that doesn't exist and for one on a project whose releases the person can't manage. A test runs both through the propose step and the tool.
2. **AC-2** A push counts a change under `findings` only when its findings moved: one added, one whose state, severity, text or rounds changed, the first sync of its review, or a new round count. A change whose only review difference is its scope or covered-by counts as `updated`. The self-sync gets the same `findings` count by the same rule, apart from `updated`. One table test runs each case through the push and the self-sync.
3. **AC-3** `sync_specclaw` takes `reviewOnly` (default false). The plugin and CI send their findings batches with it. Such a push stores only each change's review, through the same checks for duplicate numbers, unreadable records, a branch's key and an older commit, and never writes the proposal itself. It counts only `findings`, and its Repo sync row and `get_sync_push` say only "findings on N changes".
4. **AC-4** CI warns every skip a findings batch reports that the first batch didn't, once each.
5. **AC-5** A change whose findings alone are over 1 MB is sent without them. A note names it ("<dir>: review findings too large to send, so amax keeps the ones it has"), and no request is over 1 MB.
6. **AC-6** The delivery README says a finding's ref follows its proposal's key, so a rekey changes it, and audit rows keep the finding's id. SKILL.md says a change with findings sends its whole review, scope included, only in its findings batch, with `reviewOnly`.

## Tasks

- [x] `T1` — Repo sync card: a row with only findings (nothing created, updated, unchanged or withdrawn) says only "findings on N changes" (AC-3)
  Files: modules/delivery/ui/RepoSyncCard.tsx
- [x] `T2` — One refusal, word for word, for a finding ref that doesn't exist and for one on a project the person can't manage, in the propose step and the service (AC-1)
  Files: modules/delivery/server/finding-state.ts, modules/delivery/tests/finding-refusal-212.test.ts
- [x] `T3` — Findings counted only when a finding moved; a scope or covered-by move alone counts as updated; the self-sync's `SyncResult` gets `findings` by the same rule (AC-2)
  Files: modules/delivery/server/findings-sync.ts, modules/delivery/server/push.ts, modules/delivery/sync/import.ts, modules/delivery/tests/findings-count-212.test.ts
- [x] `T4` — `sync_specclaw` `reviewOnly`: the same skip checks, then only the review is stored, never the proposal, no withdrawal or hours, only `findings` counted; the plugin and CI send findings batches with it (AC-3)
  Files: modules/delivery/server/push.ts, modules/delivery/mcp.ts, scripts/specclaw-sync-ci.mjs, plugins/amax/skills/sync-specclaw/SKILL.md, modules/delivery/tests/findings-count-212.test.ts
  Depends: T3
- [x] `T5` — CI warns a skip only a findings batch reports, once; `splitPush` leaves out a change's findings over 1 MB with a note, shown by the plugin and CI (AC-4, AC-5)
  Files: scripts/specclaw-sync-ci.mjs, modules/delivery/sync/push-batches.ts, plugins/amax/scripts/src/read-specclaw.ts, plugins/amax/scripts/read-specclaw.mjs, packages/testing/tests/specclaw-sync-ci.test.ts
  Depends: T4
- [~] `T6` — Docs and the review loop at verify: the README on refs and a rekey, SKILL.md on findings batches; fix what the rounds find, with a test for each (all ACs)
  Files: modules/delivery/README.md, plugins/amax/skills/sync-specclaw/SKILL.md, modules/delivery/, scripts/, plugins/amax/
  Depends: T1, T2, T3, T4, T5

## Verify

Quality: 824 → 824 duplicated lines (lizard not_run)
