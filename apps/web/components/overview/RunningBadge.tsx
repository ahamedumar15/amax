"use client";

import { useEffect, useState } from "react";
import { PinButton } from "@amax/ui";
import type { RunningJob } from "../../lib/agent-activity";
import { whenLabel } from "../../lib/cron-label";

export const RUNNING_LISTED = 5;
const TIP = "running-jobs";

/**
 * 159 AC-6, AC-7: "N running" leads to the jobs it counts. The badge links to the Agent jobs card on Suggestions; on hover
 * or focus it lists the jobs that are on (title and next run, at most 5), the same list screen readers get as the
 * link's description. Its pin stays beside it as its own control. 157's states stay: none on shows no badge, and a
 * failed read says the count is unavailable. Review round 1 (WCAG 1.4.13): the pointer can move onto the list, and
 * Escape hides it without moving focus, until the pointer or focus leaves. Round 2: Escape is heard on the whole page
 * while the list shows, so a list opened by hovering closes even with focus elsewhere.
 */
export function RunningBadge({ running }: { running: RunningJob[] | null }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const showing = (hovered || focused) && !dismissed;
  useEffect(() => {
    if (!showing) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDismissed(true); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showing]);
  useEffect(() => { if (!hovered && !focused) setDismissed(false); }, [hovered, focused]);
  if (running === null) return <span className="chip">Running count unavailable</span>;
  if (running.length === 0) return null;
  const more = running.length - RUNNING_LISTED;
  return (
    <span className={dismissed ? "run-badge pinnable dismissed" : "run-badge pinnable"} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}>
      <a className="chip agent" href="/suggestions#agent-jobs" aria-describedby={TIP}>{running.length} running<span className="sr"> agent jobs: see which</span></a>
      <PinButton inline pin={{ label: "Agent jobs", tool: "list_agent_jobs", args: {} }} />
      <span className="run-tip" role="tooltip" id={TIP}>
        <b>Agent jobs on</b>
        <ul>{running.slice(0, RUNNING_LISTED).map((j, i) => <li key={i}>{j.title}{j.nextRunAt && ` · next ${whenLabel(j.nextRunAt, j.timezone ?? "UTC")}`}</li>)}</ul>
        {more > 0 && <span>and {more} more</span>}
      </span>
    </span>
  );
}
