# New release opens chat with the Releases page's suggestions

**Change:** 156-new-release-suggestions · **Created:** 2026-11-30 · **Review:** change

## Problem

On Releases (all projects, and a project's Releases tab), the "New release" button opens chat with the line "New
release: tell me the details and I'll fill it in." The line is misleading: the release card asks for the details, not
chat. And chat offers nothing on these pages, because Delivery has no chat suggestions for them. Raised by the product
owner, 2026-11-30.

## Mock Delta

What changes on screen, and where to see it: [`156-new-release-suggestions`](../../mock/index.html#156-new-release-suggestions)

The button stays as it is. After the click, chat shows the page's suggestion chips ("Create a release", "Which releases
are off track?") instead of the "tell me the details" line.

## Acceptance Criteria

1. **AC-1** Clicking "New release" on `/delivery/releases` or `/delivery/p/:key/releases` opens chat without the
   line "New release: tell me the details and I'll fill it in." (the button opens chat `quiet`, as New project does).
2. **AC-2** On a project's Releases tab, chat suggests "Create a release" (prompt "Create a release for this project",
   tool `create_release`) only when the viewer may create releases in that project (`delivery:release:create`).
3. **AC-3** On `/delivery/releases`, chat suggests "Create a release" (prompt "Create a release for ", tool
   `create_release`) only when the viewer may create releases in some project.
4. **AC-4** On both pages, chat suggests "Which releases are off track?" (tool `list_releases`) to everyone who can
   see the page.
5. **AC-5** End to end: Maya clicks "New release" on FLT's Releases tab, chat shows no "tell me the details" line,
   and the "Create a release" chip fills the message box with "Create a release for this project". (Amended in build: the
   scripted test model can't read the page's project, so sending isn't tested here; 124 tests the card itself.)
6. **AC-6** An engineer, who can't create releases, sees "Which releases are off track?" but not "Create a release" on
   both pages (unit test on the suggestions).

The chip is labelled "Create a release", not "New release" (product owner, during build). Its message, sent, gives
the New release card (146).

Out of scope: a release's own page (`releases/:projectKey/:version`). It has no New release button, and its pin
already offers recording a deployment.

## Tasks

- [x] `T1` — The New release button opens chat quiet, with no "tell me the details" line (AC-1)
  Files: modules/delivery/ui/ReleaseTable.tsx
- [x] `T2` — Release chat suggestions: Create a release on a project's Releases tab and on all releases, each gated by `delivery:release:create`; "Which releases are off track?" on both, with a unit test that Maya gets both and Kasun (engineer) only the off-track one (AC-2, AC-3, AC-4, AC-6)
  Files: modules/delivery/chat-suggestions.ts, modules/delivery/tests/release-suggestions-156.test.ts
- [x] `T3` — E2E: Maya clicks New release on FLT's Releases tab, sees no "tell me the details" line, and the Create a release chip fills the message box (AC-5)
  Files: apps/web/tests/e2e/delivery.spec.ts
  Depends: T1, T2

## Verify

<!-- Filled by verify: a **Verdict:** PASS|FAIL line, then one `- AC-n: pass|fail — evidence`
     line per criterion, quality before → after, preset check, and screenshot paths
     (or "compared by eye: <who>"). -->

Quality: 872 → 872 duplicated lines (repo-wide; none in 156's files, so no refactor)
