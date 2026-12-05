# PR #142's CI green: the release note's template script may write its files, and chat's in-app links pass CodeQL

**Change:** 165-pr-142-ci-green · **Created:** 2026-12-05 · **Review:** change

## Problem

PR #142 (157–164), rebuilt on main after #134's squash merge, fails two checks. **checks:** core's
`ac5-adapters.test.ts` rejects `modules/delivery/templates/build.mjs: node:fs`. That's 158's build-time script, which
writes the Word template and its bundled bytes by hand, and it isn't in the test's `FS_OK` list. Locally, the test's
known Windows path failure hid it. **CodeQL:** one high alert, "DOM text reinterpreted as HTML", at
`apps/web/components/chat/Markdown.tsx:11`. 159's `link()` puts the model's href into `<a href>` after `inApp()`, but
CodeQL doesn't count a regex test as a sanitizer. There is also one note: a missing semicolon at
`modules/git-accounts/tests/others-164.test.ts:27`. The build passed review at its final passes, so these fixes go in
their own change (as 113, 114 and 154 did).

## Mock Delta

What changes on screen, and where to see it: [`165-pr-142-ci-green`](../../mock/index.html#165-pr-142-ci-green)

No screen change: chat's in-app links look and behave the same. The deployed mock copy is refreshed to carry this section.

## Acceptance Criteria

1. **AC-1** `ac5-adapters.test.ts` allows `node:fs` in `modules/delivery/templates/build.mjs`, a build-time tool, and
   only there. Any other new `node:fs` import outside `FS_OK` still fails the test.
2. **AC-2** Chat's markdown links pass CodeQL with no "DOM text reinterpreted as HTML" alert. The href is a new value
   built from the parsed in-app path, not the model's text. The rule doesn't change: `/delivery/releases/ORB/v0.12.0`
   renders as a link. `https://evil.test/x`, `javascript:alert(1)`, `//evil.test`, `/\evil.test` and `note.docx` stay as
   the text written. `chat-markdown.test.ts` AC3 (159) passes unchanged.
3. **AC-3** `others-164.test.ts` has the missing semicolon, so CodeQL has no semicolon-insertion note.
4. **AC-4** PR #142's `checks` job and CodeQL pass, and `review-gate` still passes for 157–165.

## Tasks

- [x] `T1` — Chat's markdown link builds its href from the parsed in-app path, so CodeQL sees it sanitised; 159's rule and test unchanged (AC-2)
  Files: apps/web/components/chat/Markdown.tsx, apps/web/tests/chat-markdown.test.ts
- [x] `T2` — `FS_OK` allows 158's template build script, the missing semicolon in others-164, then core and git-accounts tests, typecheck and the review gate for 157–165 (AC-1, AC-3, AC-4)
  Files: packages/core/tests/ac5-adapters.test.ts, modules/git-accounts/tests/others-164.test.ts

## Verify

Quality: 824 → 824 duplicated lines (165 adds none; the pairs are older code)
