# Chat gives the release note's download and offers pins; "N running" shows which agents

**Change:** 159-note-download-pins-running-agents · **Created:** 2026-12-04 · **Review:** change

## Problem

- **No download in chat.** A user asked amax chat for a release note ("Give me the release note for CON v9.8.97641,
  PROD"), and the answer had no download link. `get_release_note` returns the `.docx` path, but chat's Markdown
  renders no links at all. A link the model writes shows as plain text, or the model leaves it out. 158's mock
  promised a "Download .docx" in chat.
- **Nothing to pin from chat.** Chat gives no easy way to keep what it just read. The user has to find the record's
  pin on a page.
- **"N running" leads nowhere.** The Overview's Agent activity badge (157) says "4 running" but names no agent and
  links nowhere; its only control is a pin. The jobs it counts are listed in the Agent jobs card on `/suggestions`,
  but nothing leads there.

## Mock Delta

What changes on screen, and where to see it: [`159-note-download-pins-running-agents`](../../mock/index.html#159-note-download-pins-running-agents)

- A release note answer ends with a **Download PROD .docx** button, taken from the tool's result, not from the
  model's text.
- Under it, **Pin** chips: "Pin Orbit Notes v0.12.0" and "Pin PROD release note · v0.12.0". One click adds the pin to
  chat's context, as a page's pin button does.
- A link the model writes to an amax page (`[Release v0.12.0](/delivery/releases/ORB/v0.12.0)`) is a real link.
- On the Overview, **"4 running"** is a link to the Agent jobs card on Suggestions (`/suggestions#agent-jobs`). On
  hover or focus it lists the jobs that are on, with each one's next run. The card puts the jobs that are on first.

## Acceptance Criteria

1. **AC-1** When a turn runs `get_release_note` and the note is offered, the reply shows a download button labelled
   "Download PROD .docx" or "Download UAT .docx". Its href is the tool result's `download` path, and the model's text
   can't change it. The button shows even when the model's text doesn't mention the link.
2. **AC-2** When the note isn't offered, there's no button, and chat says the reason the tool returned. One test
   covers the offered case and one the refused case.
3. **AC-3** Chat's Markdown renders `[label](href)` as a link only when the href is an in-app path: it starts with
   one `/` and isn't `//`. Any other href (`http:`, `javascript:`, `//host`, a relative path) stays plain text. A unit
   test covers each case, and the rendering stays React elements, never HTML.
4. **AC-4** After a reply, chat offers up to 3 pin chips for records the turn read with pinnable read tools, newest
   read first. Each chip reads "Pin" and the record's label, and adds that exact `PinRef` (tool and args) to chat's
   context, like `PinButton`. A record already pinned isn't offered. A release note answer offers the release
   (`get_release`) and the note (`get_release_note` with its env).
5. **AC-5** Pin chips come only from tool results the viewer was allowed to read in that turn. A failed or refused
   read offers no chip. Chips go away once the user sends the next message, as quick replies do (084).
6. **AC-6** On the Overview, the "N running" badge is a link to `/suggestions#agent-jobs`, named "N agent jobs
   running: see which". The badge keeps its pin to `list_agent_jobs`, as a separate control. The Agent jobs card has
   `id="agent-jobs"` so the link lands on it.
7. **AC-7** On hover or keyboard focus, the badge shows the jobs that are on: each job's title and next run, at most
   5, then "and N more". Screen readers get the same list through the link's description. The list comes from the
   same `list_agent_jobs` read as the count, so it always has N jobs.
8. **AC-8** The Agent jobs card lists the jobs that are on first, then the paused ones. Each row says when it last
   ran and when it runs next ("Last ran 09:00 · Next 10:00"), or "Not run yet".
9. **AC-9** "Running count unavailable" and the hidden badge at 0 stay as 157 made them. A viewer who can't read agent
   jobs gets no badge and no link.
10. **AC-10** The download button, pin chips, badge link and job list are keyboard-operable, have accessible names
    ("Download PROD release note for v9.8.97641", "Add Contoso Portal v9.8.97641 to chat"), respect reduced motion,
    and work in light and dark themes.
11. **AC-11** End to end:
    - Ask chat for a completed release's PROD note. The reply has the download button, whose href answers 200 with
      the `.docx` content type, and a pin chip that adds the release to chat's context.
    - On the Overview, focus the "N running" badge. Its list shows N job titles. Following the link lands on the
      Agent jobs card.
12. **AC-12** The `159-note-download-pins-running-agents` mock section is added, and the deployed mock copy stays
    balanced.

Out of scope: download buttons for other tools' files, pins in chat history reopened from an earlier session, and
tracking runs in progress. amax keeps no record of a run while it runs, so "running" still means "switched on" (157's
open question to the product owner).

## Tasks

## Verify
