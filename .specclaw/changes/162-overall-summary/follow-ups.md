# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/completed.ts:16` The `coalesce(r.completed_day, r.completed_at::date)` fallback and its `is not null` guard can never take effect. Migration 0027's check constraint requires completed_day to be non-null whenever status = 'completed'. The fallback is also a second copy of Delivery's day rule: it casts completed_at in the session's UTC, not in completed_zone, so it would disagree with completed_day if it ever ran. Fix: use r.completed_day directly and drop the fallback and the null guard. (round 1) <!-- fp:a8d8d06e73d1 class:other -->
- [minor docs] `apps/mock/public/mock/index.html:4396` The mock shows the release detail as 'Completed Nov 20 · released by …'. The code builds it with dayLabel (en-GB), so it reads 'Completed 20 Nov 2026', and the 162 e2e test asserts that format. Make the mock and the code agree. (round 1) <!-- fp:fc54aa39bfc1 class:other -->
- [minor wording] `apps/web/components/overview/WaitingTable.tsx:30` Approvals (timesheet weeks) can now be selected too, but the Approve selected prompt still says `Approve these ${n} decisions`. Name both kinds, or use a neutral word such as 'items'. (round 1) <!-- fp:780440649e08 class:other -->
