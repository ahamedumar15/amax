"use client";

import type { OverviewGroup, OverviewPin, OverviewWaiting } from "@amax/core";
import { PinButton } from "@amax/ui";

export const GROUP_TITLES: Record<OverviewGroup, string> = { decision: "Decisions", approval: "Approvals", alert: "Alerts", release: "Recently completed releases" };

/** 162 AC-5: only decisions and approvals are chosen for "Approve selected"; alerts and releases never are. */
export const selectable = (i: OverviewWaiting) => (i.group === "decision" || i.group === "approval") && !i.snoozeDays;

const waited = (since: string, now: number) => {
  const h = Math.max(0, Math.round((now - new Date(since).getTime()) / 3_600_000));
  return h < 24 ? `${h} h` : `${Math.round(h / 24)} d`;
};
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

type Props = {
  group: OverviewGroup; rows: OverviewWaiting[]; pin?: OverviewPin; now: number; picked: string[];
  toggle: (id: string, on: boolean) => void; ask: (rows: OverviewWaiting[], prompt: string) => void; snooze: (id: string, days: number) => void;
};

// 162 AC-2: one group of the Overall summary, its heading a row header for the rows under it. A group with no rows
// isn't shown. AC-4: a completed release's Export is a plain download of its PROD note (a read), never chat.
export function WaitingGroup({ group, rows, pin, now, picked, toggle, ask, snooze }: Props) {
  if (!rows.length) return null;
  return (
    <tbody>
      <tr className="grp"><th colSpan={6} scope="rowgroup"><span className="when">{GROUP_TITLES[group]}{pin && <PinButton pin={pin} />}</span></th></tr>
      {rows.map((i) => (
        <tr key={i.id} className="pinnable">
          <td className="sel">{selectable(i) && <input type="checkbox" aria-label={`Select: ${i.title}`} checked={picked.includes(i.id)} onChange={(e) => toggle(i.id, e.target.checked)} />}</td>
          <td><b>{i.title}</b>{i.detail && <small>{i.detail}</small>}</td>
          <td>{i.context}</td>
          <td><span className={i.agent ? "chip agent" : "chip"}>{i.raisedBy}</span></td>
          <td>{group === "release" ? <time dateTime={i.since}>{day(i.since)}</time> : i.snoozeDays ? "New" : <time dateTime={i.since}>{waited(i.since, now)}</time>}</td>
          <td className="num"><span className="when">
            {group === "release"
              ? i.download && <a className="btn sm" href={i.download} download aria-label={`Export PROD release note for ${i.title}`}>Export</a>
              : <button type="button" className="btn sm" title="Ask amax" onClick={() => ask([i], i.prompt)}>{i.action}</button>}
            {i.snoozeDays && <button type="button" className="btn sm" onClick={() => snooze(i.id, i.snoozeDays!)}>Not now<span className="sr"> ({i.snoozeDays} days): {i.title}</span></button>}
            <PinButton pin={i.pin} />
          </span></td>
        </tr>
      ))}
    </tbody>
  );
}
