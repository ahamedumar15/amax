# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/push.ts:140` A reviewOnly batch re-sends records the main batch already judged, so it raises the main batch's skips again (duplicate numbers, unreadable state.json, a branch's key conflict). Each of these sets `needsReview`, so the findings batch writes its own listed 'Needs you' row to the Repo sync card, repeating the skip lines the main batch's row already shows. Fix: in a reviewOnly batch, leave `needsReview` unset for these skips, or report them only from the main batch. (round 1) <!-- fp:0edec77e4bda class:other -->
- [minor B4] `modules/delivery/sync/import.ts:141` `!cur && r.review?.findings` restates planReview's `first = Boolean(review.findings) && !p.review_synced_at` (findings-sync.ts:22) outside storeReview, so the self-sync now decides a new change's findings count in two places. Today they agree for a new row. Prefer taking the ReviewChange that syncProposal's storeReview call returns, as the push does at push.ts:178, so there is only one rule. (round 3) <!-- fp:4a13fb9d78f3 class:other -->
