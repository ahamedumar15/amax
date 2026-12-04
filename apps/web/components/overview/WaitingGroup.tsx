"use client";

import type { ReactNode } from "react";
import type { OverviewPin, OverviewWaiting } from "@amax/core";
import { PinButton } from "@amax/ui";

/** 162 AC-5: only decisions and approvals are chosen for "Approve selected"; alerts and releases never are. */
export const selectable = (i: OverviewWaiting) => (i.group === "decision" || i.group === "approval") && !i.snoozeDays;

/**
 * 163 AC-2: how long a decision has waited, and its tone: neutral under 2 days, amber from 2, red from 7. The tone is
 * also said in words for screen readers, never by colour alone.
 */
export function waitBadge(since: string, now: number) {
  const h = Math.max(0, Math.round((now - new Date(since).getTime()) / 3_600_000));
  const text = h < 24 ? `${h} h` : `${Math.round(h / 24)} d`;
  if (h >= 7 * 24) return { text, tone: "bad", said: ", overdue" } as const;
  if (h >= 2 * 24) return { text, tone: "warn", said: ", waiting long" } as const;
  return { text, tone: "", said: "" } as const;
}

type Head = { id: string; title: string; count: number; end?: ReactNode; children: ReactNode };

/** 163 AC-1: one section of the card, labelled by its heading, with its count; the caller leaves out an empty one. */
export function SummarySection({ id, title, count, end, children }: Head) {
  return (
    <section className="os-sec" aria-labelledby={id}>
      <div className="os-sec-head"><h3 id={id}>{title}</h3><span className="os-count">{count}</span>{end && <div className="os-end">{end}</div>}</div>
      {children}
    </section>
  );
}

/** One metadata line under a title, in order; an agent (or the person it acted for) is marked as elsewhere. */
const Meta = ({ items }: { items: { text: string | null; agent?: boolean }[] }) => (
  <div className="os-meta">{items.filter((m) => m.text).map((m, n) => <span key={n} className={m.agent ? "agent" : undefined}>{m.text}</span>)}</div>
);

// 163 AC-2, AC-3: a decision or approval. Its action opens chat with the record pinned (rule 1); its pin adds it to chat.
export function DecisionRow({ i, now, picked, toggle, ask }: { i: OverviewWaiting; now: number; picked: boolean; toggle: (on: boolean) => void; ask: () => void }) {
  const w = waitBadge(i.since, now);
  return (
    <li className="os-row">
      <input type="checkbox" aria-label={`Select: ${i.title}`} checked={picked} onChange={(e) => toggle(e.target.checked)} />
      <div className="os-text">
        <div className="os-title">{i.title}{i.group === "approval" && <span className="os-tag">Approval</span>}</div>
        <Meta items={[{ text: i.context }, { text: i.raisedBy, agent: i.agent }, { text: i.detail }]} />
      </div>
      <span className="os-badge"><span className={w.tone ? `chip ${w.tone}` : "chip"}>Waiting <time dateTime={i.since}>{w.text}</time><span className="sr">{w.said}</span></span></span>
      <span className="os-actions">
        <button type="button" className="btn sm" title="Ask amax" onClick={ask}>{i.action}</button>
        <PinButton pin={i.pin} inline />
      </span>
    </li>
  );
}

// 163 AC-4: a nudge, as its own amber card. "Not now" hides it in this browser (116); nothing is written.
export function AlertCard({ i, ask, snooze }: { i: OverviewWaiting; ask: () => void; snooze: () => void }) {
  return (
    <div className="os-alert">
      <span className="os-ico" aria-hidden="true">!</span>
      <div className="os-text"><b>{i.title}</b>{i.detail && <small>{i.detail}</small>}</div>
      <span className="os-actions">
        <button type="button" className="btn sm" title="Ask amax" onClick={ask}>{i.action}</button>
        {i.snoozeDays && <button type="button" className="btn sm" onClick={snooze}>Not now<span className="sr"> ({i.snoozeDays} days): {i.title}</span></button>}
        <PinButton pin={i.pin} inline />
      </span>
    </div>
  );
}

// 163 AC-5: a recently completed release. Its Export is a plain download of its PROD note (a read, 158), never chat.
export function ReleaseRow({ i }: { i: OverviewWaiting }) {
  return (
    <li className="os-row os-rel">
      <span className="os-ok" aria-hidden="true">✓</span>
      <div className="os-text">
        <div className="os-title">{i.title}</div>
        <Meta items={[{ text: i.detail }]} />
      </div>
      <span className="os-actions">
        {i.download && <a className="btn sm" href={i.download} download aria-label={`Export PROD release note for ${i.title}`}>Export</a>}
        <PinButton pin={i.pin} inline />
      </span>
    </li>
  );
}

export type GroupHead = { pin: OverviewPin; href?: string };
