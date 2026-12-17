# Follow-ups

Deferred by the review loop: minors and pre-existing findings.

- [minor B11] `modules/delivery/server/finding-wording.ts:17` The CODE pattern refuses ordinary customer prose: any `;`, `=`, `<`, `>`, `|` or `$`, a word directly followed by `(` such as 'item(s)', and mixed-case brand names such as 'iPhone'. A PM gets refused for wording that has no code in it. Narrow the pattern to real code markers. (round 1) <!-- fp:c00439856aca class:other -->
- [minor B1] `modules/delivery/server/finding-wording.ts:26` refusalOf refuses withdrawn and minor findings but accepts a closed one. The tool's description says 'an open or resolved' finding, and a closed finding is in no note, so wording it has no effect. Refuse state 'closed' with its reason. (round 1) <!-- fp:7d0e63b211bf class:other -->
- [minor B1] `modules/delivery/server/finding-wording.ts:51` When the wording is cleared, the confirm card shows the neutral line as 'A major issue in its proposal' instead of the proposal's title, so the card doesn't match what the note will print. Read the proposal title for the finding and pass it to neutralLine. (round 1) <!-- fp:fb494eef0ee7 class:other -->
- [minor B1] `modules/delivery/mcp.ts:109` `get_release_note` now returns `issues` and `fields.known`, `found` and `unavailable`, but its description doesn't mention them. Chat isn't told how to answer about known issues or the 'not available' keys. Add them to the description. (round 1) <!-- fp:aeb76b532349 class:other -->
