// What a module puts on the Overview (068). The page knows these shapes, never the modules: each
// module's `overview` hook returns its parts, and every part carries the pin that resolves to it.
export type OverviewTone = "info" | "good" | "attention" | "problem";
export type OverviewPin = { label: string; tool: string; args: Record<string, unknown> };

/** A stat ticket at the top. `percent` draws its bar; `order` places it among the other modules' tickets. */
export type OverviewTicket = { key: string; order: number; tone: OverviewTone; label: string; value: string; note: string; percent?: number; pin: OverviewPin };

/**
 * A decision waiting on the viewer. `since` is when it started waiting (oldest shows first);
 * `prompt` is what "Ask amax" fills in, with the record pinned. Never a direct write.
 */
/**
 * `snoozeDays` (116): a nudge, not a decision; "Not now" hides it that many days in the person's browser.
 * 162: `group` places the row under its heading in the Overall summary. A `release` row is a recently completed
 * release: `since` is when it completed, and `download`, when set, is its PROD release note (a read, not chat).
 */
export type OverviewWaiting = { id: string; group: OverviewGroup; title: string; detail: string | null; context: string; raisedBy: string; agent: boolean; since: string; action: string; prompt: string; pin: OverviewPin; snoozeDays?: number; download?: string };

/** 162 AC-2: the Overall summary's groups, in the order they show. */
export const OVERVIEW_GROUPS = ["decision", "approval", "alert", "release"] as const;
/** 163 review: how many recently completed releases the summary shows; the producer and the card share this one limit. */
export const OVERVIEW_RELEASES = 5;
export type OverviewGroup = (typeof OVERVIEW_GROUPS)[number];

/** A read-only select that changes a panel through the URL. Only listed values are accepted. */
export type OverviewFilter = { param: string; label: string; value: string; options: { value: string; label: string }[] };

type PanelBase = { key: string; title: string; slot: "main" | "aside"; order: number; pin: OverviewPin };

/**
 * 160: one way of ranking a card's top contributor, shown as a tab. `empty` is what the tab says when no one qualifies;
 * `failed` when its module couldn't read it. `pin` resolves to that ranking.
 */
export type OverviewLeader = { tab: string; person: { name: string; note: string } | null; empty: string; failed?: boolean; pin: OverviewPin };

export type OverviewPanel = PanelBase & (
  | { kind: "series"; labels: string[]; series: { name: string; data: number[] }[]; filters: OverviewFilter[] }
  | { kind: "share"; total: string; caption: string; parts: { label: string; value: number; pin: OverviewPin }[] }
  | { kind: "metric"; label: string; value: string; change: number | null; leaders: OverviewLeader[] }
  | { kind: "progress"; items: { id: string; label: string; done: number; total: number; note: string; problem: boolean; pin: OverviewPin }[] }
  | { kind: "list"; items: { id: string; title: string; detail: string; tone: OverviewTone; pin: OverviewPin }[]; href: string; hrefLabel: string }
);

/** 160: `leaders` are a module's rankings for another module's metric panel (keyed `group`), added to it as tabs. */
/** 162: a summary group pinned as a whole, such as the list of completed releases; 163: `href` is its "View all" page. */
export type OverviewGroupHead = { group: OverviewGroup; pin: OverviewPin; href?: string };
export type OverviewPart = { tickets?: OverviewTicket[]; waiting?: OverviewWaiting[]; groups?: OverviewGroupHead[]; panels?: OverviewPanel[]; leaders?: { group: string; leader: OverviewLeader }[]; lede?: string };

/** URL inputs a hook may read: the series panel's filters, already checked against their options. */
export type OverviewQuery = Record<string, string | undefined>;
