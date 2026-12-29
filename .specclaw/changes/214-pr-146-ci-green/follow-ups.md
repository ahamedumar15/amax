# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [x] [minor B4] `apps/web/app/(app)/layout.tsx:19` The redirect drops the page the user was heading to. The proxy's gate() (packages/auth/src/gate.ts:22) and the GitHub callback both send signed-out visitors to /signin?next=<path>, but this path sends a bare /signin. Fix: do the redirect where the path is known (the page or a shared helper), or pass the path in a request header from the proxy, and set next the way gate() does. (round 1) <!-- fp:90dbeb753863 class:other -->
