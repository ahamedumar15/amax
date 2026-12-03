"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export const REFRESH_MS = 60_000;
const FOCUS_GAP_MS = 5_000;

type Win = Pick<Window, "addEventListener" | "removeEventListener" | "setInterval" | "clearInterval">;
type Doc = Pick<Document, "visibilityState">;

// 157 AC-1 (SCRUM-7): refresh when the window regains focus and every minute while the page is visible; never while
// the tab is hidden. A quick run of focus events refreshes once. Returns the stop function.
export function startRefresh(win: Win, doc: Doc, refresh: () => void, now: () => number = Date.now): () => void {
  let last = now();
  const run = (minGap: number) => {
    if (doc.visibilityState !== "visible" || now() - last < minGap) return;
    last = now();
    refresh();
  };
  const onFocus = () => run(FOCUS_GAP_MS);
  const timer = win.setInterval(() => run(0), REFRESH_MS);
  win.addEventListener("focus", onFocus);
  return () => {
    win.clearInterval(timer);
    win.removeEventListener("focus", onFocus);
  };
}

/** Keeps the Overview's server-rendered blocks current without a full reload (router.refresh keeps client state). */
export function OverviewRefresh() {
  const router = useRouter();
  useEffect(() => startRefresh(window, document, () => router.refresh()), [router]);
  return null;
}
