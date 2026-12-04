"use client";

import Link from "next/link";
import { useState } from "react";
import { OVERVIEW_GROUPS, type OverviewGroup, type OverviewPin, type OverviewWaiting } from "@amax/core";
import { openChat } from "@amax/ui";
import { useSnoozed } from "./useSnoozed";
import { selectable, WaitingGroup } from "./WaitingGroup";

const SHOWN = 6;
const RELEASES = 5;

// 068 AC-3: decisions waiting on the viewer, oldest first. Every action opens chat with the record
// pinned and a prompt filled in; chat runs any write after the pending-action confirm (rule 1).
// 162: the Overall summary groups them (Decisions, Approvals, Alerts) and adds the recently completed releases, which
// don't count toward the six (AC-6).
export function WaitingTable({ items: given, groups = [], now, viewerId }: { items: OverviewWaiting[]; groups?: { group: OverviewGroup; pin: OverviewPin }[]; now: number; viewerId: string }) {
  const { hidden, snooze } = useSnoozed(viewerId);
  const all = given.filter((i) => i.group !== "release" && !hidden(i.id));
  const items = [...all.slice(0, SHOWN), ...given.filter((i) => i.group === "release").slice(0, RELEASES)];
  const [picked, setPicked] = useState<string[]>([]);
  // 116 final pass: a nudge isn't a decision, so it is never selected or approved in bulk.
  const decisions = items.filter(selectable);
  const chosen = decisions.filter((i) => picked.includes(i.id));
  const toggle = (id: string, on: boolean) => setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id)));
  const ask = (rows: OverviewWaiting[], prompt: string) => { for (const r of rows) openChat({ pin: r.pin }); openChat({ prompt }); };
  return (
    <div className="card flush waiting">
      <div className="card-head"><h2>Overall summary</h2><div className="actions">
        <button type="button" className="btn primary" disabled={!chosen.length} onClick={() => ask(chosen, `Approve these ${chosen.length} decisions`)}>Approve selected</button>
      </div></div>
      {items.length ? (
        <div className="scroll-x"><table className="tbl">
          <thead><tr><th className="sel"><input type="checkbox" aria-label="Select all decisions and approvals" disabled={!decisions.length} checked={decisions.length > 0 && chosen.length === decisions.length} onChange={(e) => setPicked(e.target.checked ? decisions.map((i) => i.id) : [])} /></th><th>Item</th><th>Project</th><th>Raised by</th><th>Waiting</th><th className="num">Action</th></tr></thead>
          {OVERVIEW_GROUPS.map((g) => (
            <WaitingGroup key={g} group={g} rows={items.filter((i) => i.group === g)} pin={groups.find((p) => p.group === g)?.pin} now={now} picked={picked} toggle={toggle} ask={ask} snooze={snooze} />
          ))}
        </table></div>
      ) : <p className="muted empty-line">Nothing is waiting on you.</p>}
      {all.length > SHOWN && <p className="muted empty-line">Oldest {SHOWN} of {all.length} shown. Ask amax for the rest, or open <Link href="/suggestions">Suggestions</Link>.</p>}
    </div>
  );
}
