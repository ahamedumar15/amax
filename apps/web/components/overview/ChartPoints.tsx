type Series = { name: string; data: number[] };

const tidy = (v: number) => Math.round(v * 10) / 10;

/** The words a week's point shows and reads out (157 AC-7): its total, then each series. */
export const pointText = (label: string, series: Series[], i: number) =>
  `${label}: ${tidy(series.reduce((t, s) => t + (s.data[i] ?? 0), 0))} h (${series.map((s) => `${s.name} ${s.data[i] ?? 0} h`).join(", ")})`;

type Props = { labels: string[]; series: Series[]; x: (i: number) => number; y: (v: number) => number; top: number; bottom: number; left: number; right: number };

// 157 AC-7 (SCRUM-9): one focusable point per week. Hover or keyboard focus shows the week's total in a tooltip; CSS
// alone shows it, so it works without client code, and screen readers get the same words from aria-label.
export function ChartPoints({ labels, series, x, y, top, bottom, left, right }: Props) {
  const step = labels.length > 1 ? (right - left) / (labels.length - 1) : right - left;
  return (
    <g className="pts">
      {labels.map((l, i) => {
        const text = pointText(l, series, i);
        const peak = y(Math.max(0, ...series.map((s) => s.data[i] ?? 0)));
        const w = Math.min(right - left, text.length * 6.6 + 20);
        const tx = Math.min(Math.max(x(i) - w / 2, left), right - w);
        const ty = peak - 44 < top ? peak + 14 : peak - 44;
        return (
          <g key={l} className="pt" tabIndex={0} role="img" aria-label={text}>
            <rect className="hit" x={x(i) - step / 2} y={top} width={step} height={bottom - top} />
            <circle className="dot" cx={x(i)} cy={peak} r={6} />
            <g className="tip" aria-hidden="true"><rect x={tx} y={ty} width={w} height={30} rx={6} /><text x={tx + 10} y={ty + 19}>{text}</text></g>
          </g>
        );
      })}
    </g>
  );
}
