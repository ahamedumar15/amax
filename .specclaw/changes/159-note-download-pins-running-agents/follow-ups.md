# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [x] [minor B1] `modules/delivery/pins.ts:28` `noteOffers` always offers the note's own pin, even when the note is refused (`offered: false`). The mock section for 159 ('When the note isn't offered') shows only the release pin. Either offer the note pin only when `note.offered`, or update the mock so code and docs match, and add the refused case's `pins` to the AC2 test. (round 1) <!-- fp:9011bebdc4b4 class:other -->
- [x] [minor B11] `apps/web/components/overview/RunningBadge.tsx:24` An enabled job with no `nextRunAt` shows as '<title> · next Not yet', because `whenLabel(null)` returns 'Not yet'. Either word it as AgentJobsCard does (leave out the next part when there is no next run) or give it a clearer phrase. (round 1) <!-- fp:867b01cb3629 class:other -->
- [minor B11] `apps/web/components/chat/Chat.tsx:244` `downloads` and `pinOffers` are kept only in the live client log and are never saved, so `restoredLog` drops them. When someone reopens a conversation from History, the release note reply comes back without its download button, which AC-1 says shows even when the text doesn't mention the link. Either say in the change that offers last only for the session, or save them with the turn. (round 1) <!-- fp:37a29004f75a class:other -->
- [x] [minor style] `modules/delivery/pins.ts:32` `export const historyPin =(r` is missing a space after `=`. This is a formatting slip in an edited line. (round 1) <!-- fp:1cc373df6fa9 class:other -->
