# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B1] `modules/delivery/server/release-note.ts:76` `prLabel` only finds the number when the URL ends in digits. A PR link with a suffix such as `/files`, `/commits` or `#issuecomment-…` falls back to `#` followed by the whole URL. Match the number after `/pull/`, `/pullrequest/` or `/merge_requests/` instead. (round 1) <!-- fp:d35270d795c4 class:other -->
- [minor B6] `modules/delivery/server/proposal-card.ts:100` A type change to the type the proposal already has is still shown on a card ('Fix → Fix'). Confirming it writes the row and sets `type_set_by_person`, which stops future syncs from following the repo's Type line even though nothing changed. Refuse the change, or leave it out, when `a.type` equals the current type. (round 1) <!-- fp:14673aa13393 class:other -->
