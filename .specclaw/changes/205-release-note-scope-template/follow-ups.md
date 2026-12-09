# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/write-cards.ts:42` The card's headline, done text and button ignore `url` whenever `rename`, `isProd` or `position` is also set. A call that moves the environment and sets its URL is labelled 'Move' / 'moved …', and the URL change appears only in the field rows. Mention the URL change in the headline and done text whenever `url` is defined. (round 1) <!-- fp:bdcc84851ecc class:other -->
- [minor B2] `modules/delivery/tests/release-note-scope-205.test.ts:50` The 'linked repo that never synced' case sets `repo_url` with owner SQL instead of linking the repo through `link_project_repo`. It also gives LNK no deployment, so it never checks that a never-synced project with a deployment shows no stale warning, only the no-sync line. Link the repo through the tool and record a deployment. (round 2) <!-- fp:b3c9110fb550 class:other -->
