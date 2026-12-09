# Release note: exactly this release's proposals, in a template with no blank fields

**Change:** 205-release-note-scope-template · **Created:** 2026-12-09 · **Review:** change

## Problem

PRD v1.1 "Release Notes and Agent Run Monitoring" (8 Dec 2026), story 1: FR-01, FR-07, FR-08, part of FR-09, and the
environment URL. 158 exports PROD and UAT notes, but a PM still edits each one by hand. The template has fields amax
can't fill: the "Reviewed" row, "Issue type" and "Priority" columns, a blank URL line and empty Patch notes. Withdrawn
proposals in the release are listed. A verified proposal that was never put in a release disappears without warning.
Nothing says when the note's data is missing or out of date, and the audit line doesn't say what went into the note.
This change extends 158. It doesn't rebuild it.

## Mock Delta

What changes on screen, and where to see it: [`205-release-note-scope-template`](../../mock/index.html#205-release-note-scope-template)

- **Release page:** a "Verified, not in any release" card lists the project's unattributed proposals, each pinnable.
  A "Synced before the last deployment" warning with the sync time appears when the sync is late. A "No development
  records are synced" line appears when the project has no sync. All three are reads; moving a proposal stays in chat.
- **The exported note:** shows its new sections. Removed parts are struck through.
- **Chat:** `upsert_environment` sets an environment's URL, and the re-exported PROD note shows it.
  `get_release_note` lists the note's proposals with their sync commits, the unattributed proposals and the warning.

## Acceptance Criteria

1. **AC-1** The note's proposals are those with `release_id` = the release, excluding withdrawn ones. A fixture with
   Release 1 and Release 2 of one project gives a Release 2 note with none of Release 1's proposals. A withdrawn
   proposal in the release isn't in the note. The rule that a released proposal can't join another release is
   unchanged.
2. **AC-2** Verified proposals of the release's project that are in no release (not withdrawn) are returned as
   `unattributed` by the release-note reading. The release page shows them in a "Verified, not in any release" card,
   each row pinned to its proposal (rule 2), with an "Ask amax" intent to add them to a release (rule 1).
   `get_release_note` returns the same list. They never appear in the note itself.
3. **AC-3** When the project has no sync source, the note's feature section is replaced by the single line "No
   development records are synced for this project". No sync source means no linked repo and no applied
   `delivery.sync_push`. The release page and `get_release_note` say the same.
4. **AC-4** When the project's latest applied sync is older than the release's latest live deployment, the release
   page and `get_release_note` warn "Synced before the last deployment", with the sync time. The note itself doesn't
   carry the warning.
5. **AC-5** The template (`templates/build.mjs`) keeps its cover and footer and has these sections, in order:
   1. Release information: project, version, environment, date, prepared by and on.
   2. Overview: "Proposals in this release: N".
   3. New features: every note proposal, key and title.
   4. Deployment information: environment, date, deployed by and pipeline run.
   5. Environment URL.

   The "Reviewed" row, the Issue type and Priority columns, the Resolved and Known issues tables, Patch notes and the
   always-present URL line are gone. Bug fixes and Known issues come back in later stories. A unit test renders PROD
   and UAT notes from fixtures and asserts none of those words appear, no `{…}` tag is left, and no table cell or
   field is blank. A missing pipeline run shows "Not recorded", not an empty cell.
6. **AC-6** `delivery.environment` gains a nullable `url` (http or https, at most 500 characters, checked in the
   migration and the input schema). `upsert_environment` sets or clears it through chat's confirm, audited like
   today's environment writes. `list_environments` and `get_environment` return it. The note's Environment URL section
   shows the URLs of the environments that serve the note's environment. The section is left out when none of them
   has a URL.
7. **AC-7** PROD and UAT notes of one release list the same proposals. They differ only in deployment rows, date and
   URL, filtered by environment category as 158 does. A UAT note lists no Prod deployment or URL, and the other way
   round. 158's offer rules are unchanged: PROD for a completed Prod release, UAT once the release is deployed to UAT.
8. **AC-8** The `delivery.release.note.exported` audit line records `proposals`: each included proposal's id, key and
   the sync commit it was read at (`meta.sha`, or null when it was never synced). `get_release_note` returns the same
   list as `fields.sources`, so chat can answer "why is X in this note?".
9. **AC-9** Tests cover:
   - Unit (vitest) for AC-1 to AC-8 on the reading, the template and the audit line.
   - The existing release-note e2e, extended: a PROD download whose release page shows the unattributed card.
   - `pnpm check:graph` and the release-note tests stay green.
10. **AC-10** The mock has a `205-release-note-scope-template` section with fictional data. The deployed mock copy
    stays balanced.

**Amendment at verify (user, 2026-12-09):** loading a release page in development logged a hydration mismatch on its
`<h1>` (`tabindex="-1"`). The shell's route focus (`apps/web/components/shell/useRouteFocus.ts`) skipped only its
first run, and React runs effects twice on mount in development. The second run added `tabindex` to a
server-rendered heading that LoadSafe's Suspense boundary hadn't hydrated yet. The hook now runs only when the path
has changed. A client-side move still focuses and announces the heading (001, 059 AC-7).

Out of scope: proposal types and the Bug fixes section (story 3), review findings and Known issues (stories 2 and 4),
agent-drafted wording (FR-06), the accepted draft id and finding ids in the audit line (later FR-09 parts), and
per-workspace templates.

## Tasks

- [x] `T1` — Release page: a "Verified, not in any release" card (each row pinned to its proposal, an "Ask amax" intent to add them to a release), the "Synced before the last deployment" warning with the sync time, and the "No development records are synced for this project" line, all from the release-note reading (AC-2, AC-3, AC-4)
  Files: modules/delivery/ui/ReleasePage.tsx, modules/delivery/ui/ReleaseNoteScope.tsx, modules/delivery/ui/delivery.css
  Depends: T3
- [x] `T2` — Template: keep cover and footer; sections Release information, Overview ("Proposals in this release: N"), New features (key, title), Deployment information (environment, date, deployed by, pipeline run or "Not recorded"), Environment URL in a conditional block; remove the Reviewed row, Issue type and Priority, the Resolved and Known issues tables, Patch notes and the URL line; a no-sync block that replaces New features with the one line; rebuild release-note.docx and release-note-templates.ts (AC-3, AC-5, AC-6)
  Files: modules/delivery/templates/build.mjs, modules/delivery/templates/release-note.docx, modules/delivery/templates/release-note-templates.ts
- [x] `T3` — Release-note reading: note proposals = included and not withdrawn; `unattributed` (the project's verified proposals in no release, not withdrawn); `synced` (whether the project has a linked repo or an applied sync_push), `lastSyncAt` and `staleSync` against the release's latest live deployment; fields gain count, run, URLs filtered by the note's category, and `sources` (id, key, meta.sha); get_release_note's description updated to match (AC-1, AC-2, AC-3, AC-4, AC-6, AC-7, AC-8)
  Files: modules/delivery/server/release-note.ts, modules/delivery/server/queries.ts, modules/delivery/mcp.ts
- [x] `T4` — Environment URL: migration adding a nullable `url` to delivery.environment (http or https, at most 500 characters); `upsert_environment` sets or clears it (input schema, service, confirm card wording); `list_environments` and `get_environment` return it (AC-6)
  Files: modules/delivery/db/migrations/0030_environment_url.sql, modules/delivery/server/services.ts, modules/delivery/server/write-cards.ts, modules/delivery/server/queries.ts, modules/delivery/mcp.ts
- [x] `T5` — Audit traceability: `delivery.release.note.exported` records `proposals` (id, key, sync commit) from the same sources the tool returns (AC-8)
  Files: modules/delivery/server/release-note-file.ts
  Depends: T3
- [x] `T6` — Tests: unit tests for scope across two releases and a withdrawn proposal, unattributed proposals, no sync, stale sync, the clean template (no removed words, no `{…}`, no blank cell), URL present or left out, a UAT note with no Prod rows or URL and the reverse, the audit line's sources matching the tool's; extend the release-note e2e with the unattributed card; keep check:graph green (AC-1 to AC-9)
  Files: modules/delivery/tests/release-note-scope-205.test.ts, modules/delivery/tests/release-note-158.test.ts, modules/delivery/tests/release-fields.ts, apps/web/tests/e2e/release-note.spec.ts
  Depends: T1, T2, T3, T4, T5
- [x] `T7` — Mock: check the 205 section against the built screen and keep the deployed mock copy balanced (AC-10)
  Files: .specclaw/mock/index.html
  Depends: T1
- [~] `T8` — Verify fix: route focus runs only when the path changes, so a development double-run can't add tabindex to an unhydrated heading (amendment at verify)
  Files: apps/web/components/shell/useRouteFocus.ts

## Verify

Quality: 824 → 824 duplicated lines (repo-wide; no pair touches 205's files, so no refactor ran)
