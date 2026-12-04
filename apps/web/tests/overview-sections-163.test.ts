import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OverviewGroup, OverviewWaiting } from "@amax/core";
import { WaitingTable } from "../components/overview/WaitingTable";
import { waitBadge } from "../components/overview/WaitingGroup";
import { byAttention } from "../lib/overview";

const NOW = Date.parse("2026-12-04T12:00:00Z");
const row = (id: string, group: OverviewGroup, since: string, extra: Partial<OverviewWaiting> = {}): OverviewWaiting =>
  ({ id, group, title: id, detail: null, context: "Fleet Tracker", raisedBy: "Pipeline", agent: false, since, action: "Review", prompt: id, pin: { label: id, tool: "t", args: { id } }, ...extra });
const releases = { group: "release" as const, pin: { label: "Recently completed releases", tool: "list_recent_releases", args: {} }, href: "/delivery/releases?status=completed" };
const html = (items: OverviewWaiting[]) => renderToStaticMarkup(createElement(WaitingTable, { items: [...items].sort(byAttention), groups: [releases], now: NOW, viewerId: "u" }));
const section = (out: string, id: string) => out.slice(out.indexOf(`aria-labelledby="${id}"`), out.indexOf("</section>", out.indexOf(`aria-labelledby="${id}"`)));

describe("163 the Overall summary in sections", () => {
  it("AC1 each section is labelled by its heading and gives its count; there is no table", () => {
    const out = html([row("d1", "decision", "2026-12-03T12:00:00Z"), row("nudge", "alert", "2026-12-04T00:00:00Z", { snoozeDays: 30 }), row("Orbit Notes v0.12.0", "release", "2026-11-20")]);
    for (const [id, title] of [["os-decisions", "Pending decisions"], ["os-alerts", "Active alerts"], ["os-releases", "Recently completed releases"]]) {
      expect(out).toContain(`<section class="os-sec" aria-labelledby="${id}"><div class="os-sec-head"><h3 id="${id}">${title}</h3><span class="os-count">1</span>`);
    }
    expect(out).not.toContain("<table");
  });

  it.each([
    ["under 2 days, neutral", "2026-12-03T12:00:00Z", { text: "1 d", tone: "", said: "" }],
    ["2 days, amber", "2026-12-02T12:00:00Z", { text: "2 d", tone: "warn", said: ", waiting long" }],
    ["7 days, red and said to be overdue", "2026-11-27T12:00:00Z", { text: "7 d", tone: "bad", said: ", overdue" }],
    ["5 hours", "2026-12-04T07:00:00Z", { text: "5 h", tone: "", said: "" }],
  ])("AC2 the waiting badge: %s", (_n, since, badge) => {
    expect(waitBadge(since, NOW)).toEqual(badge);
  });

  it("AC2 a decision's metadata line, and an approval's tag", () => {
    const out = html([row("FLT-015", "decision", "2026-12-03T12:00:00Z", { raisedBy: "Claude for Kasun", agent: true, detail: "5 tasks" }), row("W42 timesheets", "approval", "2026-11-26T12:00:00Z", { context: "3 people", raisedBy: "Time" })]);
    expect(out).toContain('<div class="os-meta"><span>Fleet Tracker</span><span class="agent">Claude for Kasun</span><span>5 tasks</span></div>');
    expect(out).toContain('W42 timesheets<span class="os-tag">Approval</span>');
    expect(out).toContain('<span class="chip bad">Waiting <time dateTime="2026-11-26T12:00:00Z">8 d</time><span class="sr">, overdue</span></span>');
  });

  it("AC3 Select all and Approve selected sit in the Pending decisions header", () => {
    const head = section(html([row("d1", "decision", "2026-12-03T12:00:00Z"), row("nudge", "alert", "2026-12-04T00:00:00Z", { snoozeDays: 30 })]), "os-decisions").split("</div>")[0];
    expect(head).toContain('aria-label="Select all decisions and approvals"');
    expect(head).toContain(">Approve selected</button>");
  });

  it("AC4 an alert is its own card with its action, Not now and its pin, and no checkbox", () => {
    const alerts = section(html([row("Connect GitHub", "alert", "2026-12-04T00:00:00Z", { snoozeDays: 30, action: "Ask amax · Connect GitHub", detail: "so your commits are credited to you" })]), "os-alerts");
    expect(alerts).toContain('<div class="os-alert"><span class="os-ico" aria-hidden="true">!</span>');
    expect(alerts).toContain(">Ask amax · Connect GitHub</button>");
    expect(alerts).toContain("Not now");
    expect(alerts).toContain('aria-label="Add Connect GitHub to chat"');
    expect(alerts).not.toContain('type="checkbox"');
  });

  it("AC5 the releases header has View all and the group's pin; each release has its success mark", () => {
    const rel = section(html([row("Orbit Notes v0.12.0", "release", "2026-11-20", { detail: "Completed Nov 20 · by Ravi Perera" })]), "os-releases");
    expect(rel).toContain('<a class="os-viewall" href="/delivery/releases?status=completed">View all<span class="sr"> completed releases</span></a>');
    expect(rel).toContain('aria-label="Add Recently completed releases to chat"');
    expect(rel).toContain('<span class="os-ok" aria-hidden="true">✓</span>');
    expect(rel).toContain("Completed Nov 20 · by Ravi Perera");
  });
});
