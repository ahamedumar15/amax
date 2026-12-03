# Export a release note as Word, for PROD and UAT

**Change:** 158-release-note-export · **Created:** 2026-12-03 · **Review:** change

## Problem

The PFR "Amax Overview Page Improvements" (v0.1, 2 Dec 2026) asks for SCRUM-13 (FR-5.2, 5.3): export a release note
for a completed release. Today the release note is written by hand into the company's Word template.

The PROD and UAT templates were shared on 3 December: `ProjectName_PROD Release Note_V1.0.docx` and
`ProjectName_UAT Release Note_V1.0.docx`. amax already holds most of what they ask for:

- the project and version;
- the dates and who deployed;
- the proposals included.

## Mock Delta

What changes on screen, and where to see it: [`158-release-note-export`](../../mock/index.html#158-release-note-export)

A release's page gets an "Export release note" control with two downloads, PROD and UAT, each a Word file filled from
the release. In chat, "Give me the release note for FLT v1.8.0" returns the same content and the download link.

## Acceptance Criteria

1. **AC-1** The two templates are kept in the repo with their layout unchanged (cover, document control, table of
   contents, six sections), at `modules/delivery/templates/release-note-prod.docx` and `release-note-uat.docx`.
   Placeholder tags replace the sample text.
2. **AC-2** `GET /api/delivery/releases/:id/note?env=prod|uat` returns a `.docx` download named
   `<Project>_<PROD|UAT> Release Note_<version>.docx`.
   - It requires a signed-in viewer who can read the release, with the same check as `get_release`; anyone else gets
     403 or 404, and the response doesn't reveal whether the release exists.
   - An unknown `env` gets 400.
3. **AC-3** The file is filled from amax's data:
   - **Cover:** project name, version, and date. For PROD the date is the release's `completed_day`; for UAT it is the
     latest UAT deployment's date.
   - **Document control:** prepared by (the viewer) and the date.
   - **Scope:** the release's proposals (key, title, phase).
   - **Deployment:** environment, date and who deployed, from the release's deployments for that environment.
   - **Data amax doesn't hold** (environment URLs, issue type and priority, known issues): the field is left blank
     for the author to complete (B2).
   - Text is escaped, so a proposal title can't break the document or inject tags.
4. **AC-4** PROD export is offered only for a release with `status = completed` (FR-5.2). UAT export is offered for a
   release that has at least one UAT deployment (Q7 default). Otherwise the route answers 409 with the reason, and
   the page shows the control disabled with that reason.
5. **AC-5** A new MCP read tool, `get_release_note` (releaseId or project key and version, plus env), returns the
   filled fields as structured data and the download path.
   - It is pinnable to the release.
   - It uses the same permission check as the route, so chat and the page give the same answer (AGENTS.md rule 3).
6. **AC-6** Each export writes an audit line, `delivery.release.note.exported`, with the release, the env and the
   viewer (AGENTS.md rule 4).
7. **AC-7** On a release's page (`/delivery/releases/:projectKey/:version`), the Deployments area has an "Export
   release note" control with PROD and UAT choices. It is keyboard-operable and labelled for screen readers. It is a
   download (a read), not a write, so it doesn't go through chat.
8. **AC-8** The dependencies `docxtemplater` and `pizzip` are added to `@amax/delivery` only, and `pnpm check:graph`
   stays green.
9. **AC-9** Unit tests fill both templates from a fixture release and assert the tags were replaced, nothing is left
   as `{…}`, blanks stay blank, and a title containing `{` `}` `<` `&` comes out as literal text. An e2e test
   downloads the PROD note for a completed fixture release and checks the filename and content type.
10. **AC-10** The mock gets a `158-release-note-export` section showing the control and the chat answer, with
    fictional data. The deployed mock copy stays balanced.

Out of scope: listing completed releases on the Overview with an Export action. That is SCRUM-12's Overall summary,
which links to this route later. Also out of scope: uploading templates per workspace (Q6 follow-up), and adding
environment URLs, issue type and priority, or known issues to amax's data (B2 follow-up).

Product owner to confirm before the PR:

- **Q6:** the bundled templates carry BISTEC's branding for every amax workspace.
- **Q7:** UAT export is offered for any release with a UAT deployment.

## Tasks

<!-- Added by plan. -->

## Verify

<!-- Filled by verify. -->
