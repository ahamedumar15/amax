import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChartPoints } from "../components/overview/ChartPoints";

const series = [{ name: "Logged by agents", data: [61, 40] }, { name: "Logged by people", data: [35, 22.5] }];
const html = renderToStaticMarkup(createElement("svg", null, createElement(ChartPoints, { labels: ["W41", "W42"], series, x: (i: number) => 44 + i * 600, y: (v: number) => 220 - v, top: 16, bottom: 220, left: 44, right: 688 })));

describe("157 Hours logged points", () => {
  it("AC-7 each week is a keyboard stop whose tooltip and accessible name give the week and its total", () => {
    const points = [...html.matchAll(/<g class="pt" tabindex="0" role="img" aria-label="([^"]+)"/g)].map((m) => m[1]);
    expect(points).toEqual(["W41: 96 h (Logged by agents 61 h, Logged by people 35 h)", "W42: 62.5 h (Logged by agents 40 h, Logged by people 22.5 h)"]);
    expect(html).toContain(`<text x=`);
    expect(html.match(/<g class="tip" aria-hidden="true">/g)).toHaveLength(2);
  });
});
