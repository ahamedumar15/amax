# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B1] `modules/delivery/server/release-note.ts:76` `prLabel` only finds the number when the URL ends in digits. A PR link with a suffix such as `/files`, `/commits` or `#issuecomment-…` falls back to `#` followed by the whole URL. Match the number after `/pull/`, `/pullrequest/` or `/merge_requests/` instead. (round 1) <!-- fp:d35270d795c4 class:other -->
- [minor B6] `modules/delivery/server/proposal-card.ts:100` A type change to the type the proposal already has is still shown on a card ('Fix → Fix'). Confirming it writes the row and sets `type_set_by_person`, which stops future syncs from following the repo's Type line even though nothing changed. Refuse the change, or leave it out, when `a.type` equals the current type. (round 1) <!-- fp:14673aa13393 class:other -->
- [major B1] `modules/delivery/ui/ProposalPage.tsx:181` This fix is only an instance fix. It corrects the PR-number parse in `prLabel` (release-note.ts:77), but the proposal page still has a second copy of the same parse. That copy takes the last path segment, `pr.split("/").at(-1)`, so the page and the release note can show different numbers for the same PR link. Fix: make the page show `prLabel(pr)`, or one shared helper, so there is a single rule for reading a PR number. (round 2) <!-- fp:9d8c51cb9d46 class:other -->
