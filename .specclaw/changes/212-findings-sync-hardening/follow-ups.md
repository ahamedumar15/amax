# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/push.ts:140` A reviewOnly batch re-sends records the main batch already judged, so it raises the main batch's skips again (duplicate numbers, unreadable state.json, a branch's key conflict). Each of these sets `needsReview`, so the findings batch writes its own listed 'Needs you' row to the Repo sync card, repeating the skip lines the main batch's row already shows. Fix: in a reviewOnly batch, leave `needsReview` unset for these skips, or report them only from the main batch. (round 1) <!-- fp:0edec77e4bda class:other -->
