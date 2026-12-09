# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/write-cards.ts:42` The card's headline, done text and button ignore `url` whenever `rename`, `isProd` or `position` is also set. A call that moves the environment and sets its URL is labelled 'Move' / 'moved …', and the URL change appears only in the field rows. Mention the URL change in the headline and done text whenever `url` is defined. (round 1) <!-- fp:bdcc84851ecc class:other -->
