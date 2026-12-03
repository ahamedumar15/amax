# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [x] [minor B11] `apps/web/app/api/delivery/releases/[id]/note/route.ts:15` The route looks up `installed.find(m => m.id === "delivery")?.files?.releaseNote` through a new generic `files` manifest map. The architecture already has a mechanism for app reads (112: a slot declared in `@amax/core/slots.ts`, filled via `provides`, read with `provided()`, naming no module). This adds a second, parallel mechanism with only one user. Prefer a declared slot. (round 1) <!-- fp:e80d1a953b5b class:other -->
- [x] [minor B8] `apps/web/app/api/delivery/releases/[id]/note/route.ts:20` `filename*` uses `encodeURIComponent`, which leaves `'`, `(`, `)`, `*` and `!` unencoded. `'` is the RFC 5987 delimiter, and `'()*` are not attr-chars, so a project name containing them produces an invalid ext-value. Fix: also percent-encode `['()*!]`. (round 1) <!-- fp:a61a4d5dadc2 class:other -->
