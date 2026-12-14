import { Title } from "@solidjs/meta";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { createDebounced } from "../reactive/createDebounced";
import { motionEnter, motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";

type GraphCategory = "All" | "Time Series" | "Comparison" | "Distribution" | "Correlation" | "KPI";

const CATEGORIES: GraphCategory[] = [
  "All",
  "Time Series",
  "Comparison",
  "Distribution",
  "Correlation",
  "KPI",
];

const PALETTE = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"] as const;

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function buildLinearPath(points: { x: number; y: number }[]): string {
  return points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
}

function GraphCard(props: {
  title: string;
  subtitle: string;
  badge: string;
  category: Exclude<GraphCategory, "All">;
  activeFilter: GraphCategory;
  code: string;
  controls?: any;
  children: any;
  span?: "full" | "half";
}) {
  const [tab, setTab] = createSignal<"preview" | "code">("preview");

  return (
    <Show when={props.activeFilter === "All" || props.activeFilter === props.category}>
      <section
        class={[
          "flex flex-col rounded-xl border border-border bg-bg-surface p-5 transition-colors",
          props.span === "full" ? "lg:col-span-2" : "",
        ]}
      >
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-semibold text-text-primary">{props.title}</h2>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-tertiary">
                {props.badge}
              </span>
            </div>
            <p class="mt-0.5 text-xs text-text-secondary">{props.subtitle}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Show when={tab() === "preview" && props.controls}>
              <div class="flex flex-wrap items-center gap-1.5">{props.controls}</div>
            </Show>
            <div class="flex items-center gap-0.5 rounded-md border border-border bg-bg-surface-2 p-0.5">
              <button
                type="button"
                onClick={() => setTab("preview")}
                class={[
                  "rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors",
                  tab() === "preview" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                ]}
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => setTab("code")}
                class={[
                  "rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors",
                  tab() === "code" ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                ]}
              >
                Code
              </button>
            </div>
          </div>
        </div>
        <div class="flex-1">
          <Show
            when={tab() === "preview"}
            fallback={<CodeBlock title={props.title} language="tsx" showLineNumbers={false} code={props.code} />}
          >
            {props.children}
          </Show>
        </div>
      </section>
    </Show>
  );
}

/* 1. Multi-Series Line Chart */
function LineChartCard(props: { seed: number; filter: GraphCategory }) {
  const [smooth, setSmooth] = createSignal(true);
  const [hoverIdx, setHoverIdx] = createSignal<number | null>(null);
  const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const series = createMemo(() => {
    const s = props.seed;
    return [
      {
        name: "Requests (k)",
        color: PALETTE[0],
        values: labels.map((_, i) => Math.round(42 + Math.sin((i + s) * 0.7) * 22 + i * 3.1)),
      },
      {
        name: "Cache Hits (k)",
        color: PALETTE[1],
        values: labels.map((_, i) => Math.round(28 + Math.cos((i + s) * 0.65) * 16 + i * 2.4)),
      },
    ];
  });

  const w = 520;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = 100;

  const mapPoints = (values: number[]) =>
    values.map((v, i) => ({
      x: padL + (i / (labels.length - 1)) * plotW,
      y: padT + plotH - (v / maxVal) * plotH,
      v,
    }));

  return (
    <GraphCard
      title="Multi-Series Line Chart"
      subtitle="Smooth cubic vs linear interpolation with interactive point inspection."
      badge="Line"
      category="Time Series"
      activeFilter={props.filter}
      code={`<svg viewBox="0 0 520 210" class="w-full">
  <For each={series()}>
    {(s) => <path d={smooth() ? buildSmoothPath(s.pts) : buildLinearPath(s.pts)} fill="none" stroke={s.color} stroke-width="2.25" />}
  </For>
</svg>`}
      controls={
        <button
          type="button"
          onClick={() => setSmooth((v) => !v)}
          class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
        >
          {smooth() ? "Curve: Smooth" : "Curve: Linear"}
        </button>
      }
    >
      <div class="relative">
        <svg viewBox={`0 0 ${w} ${h}`} class="w-full overflow-visible">
          <For each={[0, 25, 50, 75, 100]}>
            {(tick) => {
              const y = padT + plotH - (tick / maxVal) * plotH;
              return (
                <g>
                  <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                  <text x={padL - 8} y={y + 3} text-anchor="end" class="fill-text-tertiary font-mono text-[10px]">
                    {tick}
                  </text>
                </g>
              );
            }}
          </For>

          <For each={labels}>
            {(lbl, i) => (
              <text
                x={padL + (i() / (labels.length - 1)) * plotW}
                y={h - 6}
                text-anchor="middle"
                class="fill-text-tertiary font-mono text-[10px]"
              >
                {lbl}
              </text>
            )}
          </For>

          <For each={series()}>
            {(s) => {
              const pts = createMemo(() => mapPoints(s.values));
              const d = createMemo(() => (smooth() ? buildSmoothPath(pts()) : buildLinearPath(pts())));
              return (
                <g>
                  <path d={d()} fill="none" stroke={s.color} stroke-width="2.25" stroke-linecap="round" />
                  <For each={pts()}>
                    {(pt, i) => (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx() === i() ? 5 : 3}
                        fill={s.color}
                        class="transition-all duration-150 cursor-pointer"
                        onMouseEnter={() => setHoverIdx(i())}
                        onMouseLeave={() => setHoverIdx(null)}
                      />
                    )}
                  </For>
                </g>
              );
            }}
          </For>

          <Show when={hoverIdx() !== null}>
            {(() => {
              const idx = hoverIdx()!;
              const x = padL + (idx / (labels.length - 1)) * plotW;
              return (
                <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="currentColor" class="text-border-strong" stroke-dasharray="2 2" />
              );
            })()}
          </Show>
        </svg>

        <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-4">
            <For each={series()}>
              {(s) => (
                <span class="inline-flex items-center gap-1.5 text-text-secondary">
                  <span class="h-2 w-2 rounded-full" style={{ "background-color": s.color }} />
                  {s.name}
                </span>
              )}
            </For>
          </div>
          <span class="font-mono text-[11px] text-text-tertiary">
            <Show when={hoverIdx() !== null} fallback="Hover any node to inspect">
              {labels[hoverIdx()!]}: {series()[0].values[hoverIdx()!]}k / {series()[1].values[hoverIdx()!]}k
            </Show>
          </span>
        </div>
      </div>
    </GraphCard>
  );
}

/* 2. Stacked / Gradient Area Chart */
function AreaChartCard(props: { seed: number; filter: GraphCategory }) {
  const [range, setRange] = createSignal<"7D" | "30D" | "90D">("30D");

  const data = createMemo(() => {
    const count = range() === "7D" ? 7 : range() === "30D" ? 12 : 16;
    const mult = range() === "7D" ? 1 : range() === "30D" ? 1.2 : 1.45;
    return Array.from({ length: count }, (_, i) => ({
      label: range() === "7D" ? `D${i + 1}` : `W${i + 1}`,
      organic: Math.round((32 + Math.sin((i + props.seed) * 0.8) * 14 + i * 1.4) * mult),
      direct: Math.round((18 + Math.cos((i + props.seed) * 0.7) * 9 + i * 0.9) * mult),
    }));
  });

  const w = 520;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = createMemo(() => Math.max(...data().map((d) => d.organic + d.direct), 100));

  const buildArea = (pts: { x: number; y: number }[], baseY: number) => {
    if (pts.length === 0) return "";
    return `${buildSmoothPath(pts)} L ${pts[pts.length - 1].x} ${baseY} L ${pts[0].x} ${baseY} Z`;
  };

  return (
    <GraphCard
      title="Stacked Area Chart"
      subtitle="Gradient-filled cumulative traffic volume across selectable windows."
      badge="Area"
      category="Time Series"
      activeFilter={props.filter}
      code={`<svg viewBox="0 0 520 210" class="w-full">
  <defs>
    <linearGradient id="areaGrad1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.02" />
    </linearGradient>
  </defs>
  <path d={buildArea(totalPts, baseY)} fill="url(#areaGrad1)" />
  <path d={buildSmoothPath(totalPts)} fill="none" stroke="#8b5cf6" stroke-width="2" />
</svg>`}
      controls={
        <div class="flex items-center gap-1 rounded-md border border-border bg-bg-surface-2 p-0.5">
          <For each={["7D", "30D", "90D"] as const}>
            {(r) => (
              <button
                type="button"
                onClick={() => setRange(r)}
                class={[
                  "rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors",
                  range() === r ? "bg-bg-surface text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary",
                ]}
              >
                {r}
              </button>
            )}
          </For>
        </div>
      }
    >
      <svg viewBox={`0 0 ${w} ${h}`} class="w-full overflow-visible">
        <defs>
          <linearGradient id="areaGrad1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color={PALETTE[3]} stop-opacity="0.45" />
            <stop offset="100%" stop-color={PALETTE[3]} stop-opacity="0.02" />
          </linearGradient>
          <linearGradient id="areaGrad2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color={PALETTE[5]} stop-opacity="0.45" />
            <stop offset="100%" stop-color={PALETTE[5]} stop-opacity="0.02" />
          </linearGradient>
        </defs>

        <For each={[0, 0.25, 0.5, 0.75, 1]}>
          {(ratio) => {
            const y = padT + plotH * (1 - ratio);
            return (
              <g>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                <text x={padL - 8} y={y + 3} text-anchor="end" class="fill-text-tertiary font-mono text-[10px]">
                  {Math.round(maxVal() * ratio)}
                </text>
              </g>
            );
          }}
        </For>

        {(() => {
          const rows = data();
          const m = maxVal();
          const baseY = padT + plotH;
          const totalPts = rows.map((d, i) => ({
            x: padL + (i / Math.max(rows.length - 1, 1)) * plotW,
            y: padT + plotH - ((d.organic + d.direct) / m) * plotH,
          }));
          const directPts = rows.map((d, i) => ({
            x: padL + (i / Math.max(rows.length - 1, 1)) * plotW,
            y: padT + plotH - (d.direct / m) * plotH,
          }));

          return (
            <g>
              <path d={buildArea(totalPts, baseY)} fill="url(#areaGrad1)" />
              <path d={buildSmoothPath(totalPts)} fill="none" stroke={PALETTE[3]} stroke-width="2" />
              <path d={buildArea(directPts, baseY)} fill="url(#areaGrad2)" />
              <path d={buildSmoothPath(directPts)} fill="none" stroke={PALETTE[5]} stroke-width="2" />
            </g>
          );
        })()}

        <For each={data()}>
          {(d, i) => (
            <Show when={i() % 2 === 0 || data().length <= 8}>
              <text
                x={padL + (i() / Math.max(data().length - 1, 1)) * plotW}
                y={h - 6}
                text-anchor="middle"
                class="fill-text-tertiary font-mono text-[10px]"
              >
                {d.label}
              </text>
            </Show>
          )}
        </For>
      </svg>

      <div class="mt-2 flex items-center gap-4 text-xs text-text-secondary">
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2 w-2 rounded-full" style={{ "background-color": PALETTE[3] }} />
          Total Traffic
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2 w-2 rounded-full" style={{ "background-color": PALETTE[5] }} />
          Direct Sessions
        </span>
      </div>
    </GraphCard>
  );
}

/* 3. Grouped / Stacked Bar Chart */
function BarChartCard(props: { seed: number; filter: GraphCategory }) {
  const [stacked, setStacked] = createSignal(false);
  const [hoverCol, setHoverCol] = createSignal<number | null>(null);
  const quarters = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"];

  const rows = createMemo(() =>
    quarters.map((q, i) => ({
      label: q,
      a: Math.round(35 + ((i * 17 + props.seed * 13) % 45)),
      b: Math.round(25 + ((i * 23 + props.seed * 7) % 40)),
    }))
  );

  const w = 520;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = createMemo(() =>
    stacked() ? Math.max(...rows().map((r) => r.a + r.b), 120) : 100
  );

  return (
    <GraphCard
      title="Grouped & Stacked Bar Chart"
      subtitle="Compare discrete categories side-by-side or stacked totals."
      badge="Bar"
      category="Comparison"
      activeFilter={props.filter}
      code={`<svg viewBox="0 0 520 210" class="w-full">
  <For each={rows()}>
    {(row, i) => (
      <rect x={cx(i())} y={padT + plotH - hA(row)} width={barW} height={hA(row)} rx="4" fill="#10b981" />
    )}
  </For>
</svg>`}
      controls={
        <button
          type="button"
          onClick={() => setStacked((v) => !v)}
          class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
        >
          {stacked() ? "Mode: Stacked" : "Mode: Grouped"}
        </button>
      }
    >
      <svg viewBox={`0 0 ${w} ${h}`} class="w-full overflow-visible">
        <For each={[0, 0.25, 0.5, 0.75, 1]}>
          {(ratio) => {
            const y = padT + plotH * (1 - ratio);
            return (
              <g>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                <text x={padL - 8} y={y + 3} text-anchor="end" class="fill-text-tertiary font-mono text-[10px]">
                  {Math.round(maxVal() * ratio)}
                </text>
              </g>
            );
          }}
        </For>

        <For each={rows()}>
          {(row, i) => {
            const slotW = () => plotW / rows().length;
            const cx = () => padL + i() * slotW() + slotW() / 2;
            const barW = () => (stacked() ? Math.min(34, slotW() * 0.48) : Math.min(18, slotW() * 0.28));
            const hA = () => (row.a / maxVal()) * plotH;
            const hB = () => (row.b / maxVal()) * plotH;
            const isHovered = () => hoverCol() === i();

            return (
              <g
                class="cursor-pointer"
                onMouseEnter={() => setHoverCol(i())}
                onMouseLeave={() => setHoverCol(null)}
              >
                <Show
                  when={stacked()}
                  fallback={
                    <>
                      <rect
                        x={cx() - barW() - 2}
                        y={padT + plotH - hA()}
                        width={barW()}
                        height={hA()}
                        rx="4"
                        fill={PALETTE[0]}
                        opacity={hoverCol() === null || isHovered() ? 1 : 0.45}
                        class="transition-all duration-300 ease-out"
                      />
                      <rect
                        x={cx() + 2}
                        y={padT + plotH - hB()}
                        width={barW()}
                        height={hB()}
                        rx="4"
                        fill={PALETTE[2]}
                        opacity={hoverCol() === null || isHovered() ? 1 : 0.45}
                        class="transition-all duration-300 ease-out"
                      />
                    </>
                  }
                >
                  <rect
                    x={cx() - barW() / 2}
                    y={padT + plotH - hA()}
                    width={barW()}
                    height={hA()}
                    rx="3"
                    fill={PALETTE[0]}
                    opacity={hoverCol() === null || isHovered() ? 1 : 0.45}
                    class="transition-all duration-300 ease-out"
                  />
                  <rect
                    x={cx() - barW() / 2}
                    y={padT + plotH - hA() - hB() - 2}
                    width={barW()}
                    height={hB()}
                    rx="3"
                    fill={PALETTE[2]}
                    opacity={hoverCol() === null || isHovered() ? 1 : 0.45}
                    class="transition-all duration-300 ease-out"
                  />
                </Show>

                <text x={cx()} y={h - 6} text-anchor="middle" class="fill-text-tertiary font-mono text-[10px]">
                  {row.label}
                </text>
              </g>
            );
          }}
        </For>
      </svg>

      <div class="mt-2 flex items-center justify-between text-xs text-text-secondary">
        <div class="flex items-center gap-4">
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-sm" style={{ "background-color": PALETTE[0] }} />
            Compute
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-sm" style={{ "background-color": PALETTE[2] }} />
            Storage
          </span>
        </div>
        <span class="font-mono text-[11px] text-text-tertiary">
          <Show when={hoverCol() !== null} fallback="Hover bars to compare">
            {rows()[hoverCol()!].label}: {rows()[hoverCol()!].a} + {rows()[hoverCol()!].b}
          </Show>
        </span>
      </div>
    </GraphCard>
  );
}

/* 4. Horizontal Ranked Bar Chart */
function HorizontalBarCard(props: { seed: number; filter: GraphCategory }) {
  const items = createMemo(() => {
    const raw = [
      { label: "Solid 2.0 Core", val: 88 + ((props.seed * 3) % 11), color: PALETTE[0] },
      { label: "Wasm Edge Kernel", val: 72 + ((props.seed * 7) % 18), color: PALETTE[1] },
      { label: "Motion Primitives", val: 64 + ((props.seed * 5) % 20), color: PALETTE[3] },
      { label: "AI Elements", val: 54 + ((props.seed * 11) % 24), color: PALETTE[4] },
      { label: "SSG Markdown", val: 46 + ((props.seed * 9) % 22), color: PALETTE[5] },
    ];
    return raw.sort((a, b) => b.val - a.val);
  });

  return (
    <GraphCard
      title="Horizontal Bar Chart"
      subtitle="Ranked adoption & bundle share breakdown."
      badge="H-Bar"
      category="Comparison"
      activeFilter={props.filter}
      code={`<For each={items()}>
  {(item) => (
    <div class="h-2.5 w-full overflow-hidden rounded-full bg-bg-surface-2">
      <div class="h-full rounded-full" style={{ width: \`\${item.val}%\`, "background-color": item.color }} />
    </div>
  )}
</For>`}
    >
      <div class="flex flex-col gap-3.5 pt-1">
        <For each={items()}>
          {(item) => (
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-text-primary">{item.label}</span>
                <span class="font-mono text-[11px] text-text-secondary tabular-nums">{item.val}%</span>
              </div>
              <div class="h-2.5 w-full overflow-hidden rounded-full bg-bg-surface-2">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  style={{ width: `${item.val}%`, "background-color": item.color }}
                />
              </div>
            </div>
          )}
        </For>
      </div>
    </GraphCard>
  );
}

/* 5. Pie & Donut Chart */
function DonutChartCard(props: { seed: number; filter: GraphCategory }) {
  const [donut, setDonut] = createSignal(true);
  const [activeIdx, setActiveIdx] = createSignal<number | null>(null);

  const slices = createMemo(() => [
    { label: "Core UI", value: 38 + (props.seed % 9), color: PALETTE[0] },
    { label: "AI & Chat", value: 24 + ((props.seed * 3) % 7), color: PALETTE[1] },
    { label: "Motion", value: 18 + ((props.seed * 5) % 6), color: PALETTE[3] },
    { label: "Wasm", value: 12 + ((props.seed * 2) % 6), color: PALETTE[2] },
    { label: "Reactive", value: 10 + ((props.seed * 4) % 5), color: PALETTE[4] },
  ]);

  const total = createMemo(() => slices().reduce((sum, s) => sum + s.value, 0));

  const arcs = createMemo(() => {
    let acc = -Math.PI / 2;
    const sum = total();
    const r = 74;
    const innerR = donut() ? 46 : 0;
    const cx = 95;
    const cy = 95;

    return slices().map((s) => {
      const angle = (s.value / sum) * Math.PI * 2;
      const start = acc;
      const end = acc + angle;
      acc = end;
      const large = angle > Math.PI ? 1 : 0;

      const x1 = cx + r * Math.cos(start);
      const y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end);
      const y2 = cy + r * Math.sin(end);

      if (!donut()) {
        return {
          ...s,
          pct: Math.round((s.value / sum) * 100),
          d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`,
        };
      }

      const ix1 = cx + innerR * Math.cos(end);
      const iy1 = cy + innerR * Math.sin(end);
      const ix2 = cx + innerR * Math.cos(start);
      const iy2 = cy + innerR * Math.sin(start);

      return {
        ...s,
        pct: Math.round((s.value / sum) * 100),
        d: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2} Z`,
      };
    });
  });

  return (
    <GraphCard
      title="Pie & Donut Chart"
      subtitle="Proportional breakdown with interactive slice focus."
      badge={donut() ? "Donut" : "Pie"}
      category="Distribution"
      activeFilter={props.filter}
      code={`<svg width="190" height="190" viewBox="0 0 190 190">
  <For each={arcs()}>
    {(arc, i) => (
      <path d={arc.d} fill={arc.color} onMouseEnter={() => setActiveIdx(i())} />
    )}
  </For>
</svg>`}
      controls={
        <button
          type="button"
          onClick={() => setDonut((v) => !v)}
          class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
        >
          {donut() ? "Switch to Pie" : "Switch to Donut"}
        </button>
      }
    >
      <div class="flex flex-col items-center gap-5 sm:flex-row">
        <div class="relative shrink-0">
          <svg width="190" height="190" viewBox="0 0 190 190">
            <For each={arcs()}>
              {(arc, i) => (
                <path
                  d={arc.d}
                  fill={arc.color}
                  stroke="var(--bg-surface, #0b0d10)"
                  stroke-width="2"
                  opacity={activeIdx() === null || activeIdx() === i() ? 1 : 0.45}
                  class="cursor-pointer transition-opacity duration-150"
                  onMouseEnter={() => setActiveIdx(i())}
                  onMouseLeave={() => setActiveIdx(null)}
                />
              )}
            </For>
          </svg>
          <Show when={donut()}>
            <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span class="font-mono text-lg font-bold text-text-primary tabular-nums">
                {activeIdx() !== null ? `${arcs()[activeIdx()!].pct}%` : total()}
              </span>
              <span class="text-[10px] text-text-tertiary">
                {activeIdx() !== null ? arcs()[activeIdx()!].label : "Total Units"}
              </span>
            </div>
          </Show>
        </div>

        <div class="grid w-full gap-2">
          <For each={arcs()}>
            {(arc, i) => (
              <div
                onMouseEnter={() => setActiveIdx(i())}
                onMouseLeave={() => setActiveIdx(null)}
                class={[
                  "flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs cursor-pointer transition-colors",
                  activeIdx() === i()
                    ? "border-border-strong bg-bg-surface-2"
                    : "border-border-subtle bg-bg-surface-2/40",
                ]}
              >
                <span class="flex items-center gap-2 text-text-primary">
                  <span class="h-2.5 w-2.5 rounded-full" style={{ "background-color": arc.color }} />
                  {arc.label}
                </span>
                <span class="font-mono text-[11px] text-text-secondary tabular-nums">
                  {arc.value} ({arc.pct}%)
                </span>
              </div>
            )}
          </For>
        </div>
      </div>
    </GraphCard>
  );
}

/* 6. Radar / Spider Chart */
function RadarChartCard(props: { seed: number; filter: GraphCategory }) {
  const axes = ["Speed", "A11y", "DX", "Motion", "Bundle", "SSG"];
  const cx = 110;
  const cy = 100;
  const maxR = 72;

  const seriesA = createMemo(() =>
    axes.map((_, i) => 68 + ((i * 13 + props.seed * 7) % 30))
  );
  const seriesB = createMemo(() =>
    axes.map((_, i) => 52 + ((i * 17 + props.seed * 11) % 34))
  );

  const toPolygon = (values: number[]) =>
    values
      .map((val, i) => {
        const angle = (i / axes.length) * Math.PI * 2 - Math.PI / 2;
        const r = (val / 100) * maxR;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      })
      .join(" ");

  return (
    <GraphCard
      title="Radar / Spider Chart"
      subtitle="Multi-axis capability comparison across two benchmarks."
      badge="Radar"
      category="Comparison"
      activeFilter={props.filter}
      code={`<svg width="220" height="200" viewBox="0 0 220 200">
  <polygon points={toPolygon(seriesB())} fill="#3b82f6" fill-opacity="0.22" stroke="#3b82f6" stroke-width="2" />
  <polygon points={toPolygon(seriesA())} fill="#10b981" fill-opacity="0.25" stroke="#10b981" stroke-width="2" />
</svg>`}
    >
      <div class="flex flex-col items-center gap-4 sm:flex-row">
        <svg width="220" height="200" viewBox="0 0 220 200" class="shrink-0 overflow-visible">
          <For each={[0.25, 0.5, 0.75, 1]}>
            {(ring) => {
              const pts = axes
                .map((_, i) => {
                  const angle = (i / axes.length) * Math.PI * 2 - Math.PI / 2;
                  const r = maxR * ring;
                  return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
                })
                .join(" ");
              return <polygon points={pts} fill="none" stroke="currentColor" class="text-border-subtle" />;
            }}
          </For>

          <For each={axes}>
            {(axis, i) => {
              const angle = () => (i() / axes.length) * Math.PI * 2 - Math.PI / 2;
              return (
                <g>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={cx + maxR * Math.cos(angle())}
                    y2={cy + maxR * Math.sin(angle())}
                    stroke="currentColor"
                    class="text-border-subtle"
                  />
                  <text
                    x={cx + (maxR + 18) * Math.cos(angle())}
                    y={cy + (maxR + 18) * Math.sin(angle()) + 3}
                    text-anchor="middle"
                    class="fill-text-tertiary font-mono text-[10px]"
                  >
                    {axis}
                  </text>
                </g>
              );
            }}
          </For>

          <polygon
            points={toPolygon(seriesB())}
            fill={PALETTE[1]}
            fill-opacity="0.22"
            stroke={PALETTE[1]}
            stroke-width="2"
            class="transition-all duration-500 ease-out"
          />
          <polygon
            points={toPolygon(seriesA())}
            fill={PALETTE[0]}
            fill-opacity="0.25"
            stroke={PALETTE[0]}
            stroke-width="2"
            class="transition-all duration-500 ease-out"
          />
        </svg>

        <div class="flex flex-1 flex-col gap-2 text-xs">
          <div class="flex items-center justify-between rounded-md border border-border-subtle bg-bg-surface-2/40 px-3 py-2">
            <span class="flex items-center gap-2 text-text-primary">
              <span class="h-2.5 w-2.5 rounded-full" style={{ "background-color": PALETTE[0] }} />
              solidUI v2
            </span>
            <span class="font-mono text-[11px] text-text-secondary">
              Avg {Math.round(seriesA().reduce((a, b) => a + b, 0) / axes.length)}
            </span>
          </div>
          <div class="flex items-center justify-between rounded-md border border-border-subtle bg-bg-surface-2/40 px-3 py-2">
            <span class="flex items-center gap-2 text-text-primary">
              <span class="h-2.5 w-2.5 rounded-full" style={{ "background-color": PALETTE[1] }} />
              Baseline
            </span>
            <span class="font-mono text-[11px] text-text-secondary">
              Avg {Math.round(seriesB().reduce((a, b) => a + b, 0) / axes.length)}
            </span>
          </div>
        </div>
      </div>
    </GraphCard>
  );
}

/* 7. Scatter & Bubble Plot */
function ScatterChartCard(props: { seed: number; filter: GraphCategory }) {
  const [hoverPoint, setHoverPoint] = createSignal<number | null>(null);

  const points = createMemo(() =>
    Array.from({ length: 18 }, (_, i) => ({
      id: i,
      x: 10 + ((i * 29 + props.seed * 19) % 82),
      y: 12 + ((i * 37 + props.seed * 13) % 78),
      r: 4 + ((i * 7 + props.seed * 3) % 9),
      color: PALETTE[i % PALETTE.length],
      label: `Node-${i + 1}`,
    }))
  );

  const w = 520;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  return (
    <GraphCard
      title="Scatter & Bubble Plot"
      subtitle="Two-variable correlation with weighted bubble radius."
      badge="Scatter"
      category="Correlation"
      activeFilter={props.filter}
      code={`<svg viewBox="0 0 520 210" class="w-full">
  <For each={points()}>
    {(pt) => <circle cx={cx(pt)} cy={cy(pt)} r={pt.r} fill={pt.color} fill-opacity="0.72" />}
  </For>
</svg>`}
    >
      <svg viewBox={`0 0 ${w} ${h}`} class="w-full overflow-visible">
        <For each={[0, 25, 50, 75, 100]}>
          {(tick) => {
            const y = padT + plotH - (tick / 100) * plotH;
            const x = padL + (tick / 100) * plotW;
            return (
              <g>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                <line x1={x} x2={x} y1={padT} y2={padT + plotH} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                <text x={padL - 8} y={y + 3} text-anchor="end" class="fill-text-tertiary font-mono text-[10px]">
                  {tick}
                </text>
                <text x={x} y={h - 6} text-anchor="middle" class="fill-text-tertiary font-mono text-[10px]">
                  {tick}
                </text>
              </g>
            );
          }}
        </For>

        <For each={points()}>
          {(pt) => {
            const cx = padL + (pt.x / 100) * plotW;
            const cy = padT + plotH - (pt.y / 100) * plotH;
            const active = hoverPoint() === pt.id;
            return (
              <circle
                cx={cx}
                cy={cy}
                r={active ? pt.r + 2.5 : pt.r}
                fill={pt.color}
                fill-opacity={hoverPoint() === null || active ? 0.72 : 0.25}
                stroke={pt.color}
                stroke-width="1.5"
                class="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHoverPoint(pt.id)}
                onMouseLeave={() => setHoverPoint(null)}
              />
            );
          }}
        </For>
      </svg>

      <div class="mt-2 flex items-center justify-between font-mono text-[11px] text-text-tertiary">
        <span>X: Throughput (req/s) · Y: Cache Efficiency (%)</span>
        <span>
          <Show when={hoverPoint() !== null} fallback="Hover bubble to inspect">
            {points()[hoverPoint()!].label}: ({points()[hoverPoint()!].x}, {points()[hoverPoint()!].y}) · w={points()[hoverPoint()!].r}
          </Show>
        </span>
      </div>
    </GraphCard>
  );
}

/* 8. Activity Heatmap */
function HeatmapCard(props: { seed: number; filter: GraphCategory }) {
  const [hoverCell, setHoverCell] = createSignal<{ day: string; week: number; val: number } | null>(null);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeks = 14;

  const grid = createMemo(() =>
    days.map((day, dIdx) =>
      Array.from({ length: weeks }, (_, wIdx) => ({
        day,
        week: wIdx + 1,
        val: ((dIdx * 11 + wIdx * 7 + props.seed * 5) % 5),
      }))
    )
  );

  const cellColors = [
    "bg-bg-surface-2",
    "bg-emerald-500/25",
    "bg-emerald-500/45",
    "bg-emerald-500/70",
    "bg-emerald-500",
  ];

  return (
    <GraphCard
      title="Activity Heatmap Matrix"
      subtitle="Intensity distribution across days and weekly buckets."
      badge="Heatmap"
      category="Correlation"
      activeFilter={props.filter}
      code={`<For each={grid()}>
  {(row) => (
    <div class="flex items-center gap-1.5">
      <For each={row}>
        {(cell) => <button class={cellColors[cell.val]} onMouseEnter={() => setHoverCell(cell)} />}
      </For>
    </div>
  )}
</For>`}
    >
      <div class="overflow-x-auto">
        <div class="inline-flex flex-col gap-1.5">
          <For each={grid()}>
            {(row) => (
              <div class="flex items-center gap-1.5">
                <span class="w-8 font-mono text-[10px] text-text-tertiary">{row[0].day}</span>
                <For each={row}>
                  {(cell) => (
                    <button
                      type="button"
                      onMouseEnter={() => setHoverCell(cell)}
                      onMouseLeave={() => setHoverCell(null)}
                      aria-label={`${cell.day} W${cell.week}: level ${cell.val}`}
                      class={[
                        "h-4 w-4 rounded-[3px] border border-border-subtle transition-transform hover:scale-110 cursor-pointer",
                        cellColors[cell.val],
                      ]}
                    />
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-tertiary">
        <span class="font-mono">
          <Show when={hoverCell()} fallback="Hover any cell to inspect">
            {(c) => `${c().day} · Week ${c().week}: ${c().val * 25}% load`}
          </Show>
        </span>
        <div class="flex items-center gap-1">
          <span>Less</span>
          <For each={cellColors}>
            {(cls) => <span class={`h-3 w-3 rounded-[2px] border border-border-subtle ${cls}`} />}
          </For>
          <span>More</span>
        </div>
      </div>
    </GraphCard>
  );
}

/* 9. Radial Gauges & Progress Rings */
function RadialGaugeCard(props: { seed: number; filter: GraphCategory }) {
  const gauges = createMemo(() => [
    { label: "Performance", val: 92 + (props.seed % 8), color: PALETTE[0] },
    { label: "Accessibility", val: 88 + ((props.seed * 3) % 11), color: PALETTE[1] },
    { label: "Best Practices", val: 84 + ((props.seed * 5) % 14), color: PALETTE[3] },
    { label: "SEO Score", val: 90 + ((props.seed * 2) % 9), color: PALETTE[5] },
  ]);

  const r = 34;
  const c = 2 * Math.PI * r;

  return (
    <GraphCard
      title="Radial Progress Rings"
      subtitle="Circular KPI gauges with proportional stroke-dashoffset arcs."
      badge="Radial"
      category="KPI"
      activeFilter={props.filter}
      code={`<svg width="80" height="80" viewBox="0 0 80 80" class="-rotate-90">
  <circle cx="40" cy="40" r={34} stroke-dasharray={String(c)} stroke-dashoffset={c - (val / 100) * c} />
</svg>`}
    >
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <For each={gauges()}>
          {(g) => {
            const offset = () => c - (g.val / 100) * c;
            return (
              <div class="flex flex-col items-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3 text-center">
                <div class="relative flex h-20 w-20 items-center justify-center">
                  <svg width="80" height="80" viewBox="0 0 80 80" class="-rotate-90">
                    <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" stroke-width="6" class="text-border-subtle" />
                    <circle
                      cx="40"
                      cy="40"
                      r={r}
                      fill="none"
                      stroke={g.color}
                      stroke-width="6"
                      stroke-linecap="round"
                      stroke-dasharray={String(c)}
                      stroke-dashoffset={offset()}
                      class="transition-all duration-500"
                    />
                  </svg>
                  <span class="absolute font-mono text-sm font-bold text-text-primary tabular-nums">{g.val}%</span>
                </div>
                <span class="mt-1.5 text-xs font-medium text-text-secondary">{g.label}</span>
              </div>
            );
          }}
        </For>
      </div>
    </GraphCard>
  );
}

/* 10. Conversion Funnel Chart */
function FunnelChartCard(props: { seed: number; filter: GraphCategory }) {
  const stages = createMemo(() => [
    { label: "Visited Docs", count: 12400 + props.seed * 120, color: PALETTE[1] },
    { label: "Inspected Component", count: 8900 + props.seed * 80, color: PALETTE[5] },
    { label: "Copied Snippet", count: 5200 + props.seed * 60, color: PALETTE[0] },
    { label: "Installed via CLI / MCP", count: 2950 + props.seed * 40, color: PALETTE[3] },
  ]);

  const top = createMemo(() => stages()[0].count);

  return (
    <GraphCard
      title="Conversion Funnel Chart"
      subtitle="Stage-by-stage drop-off and conversion rate."
      badge="Funnel"
      category="Distribution"
      activeFilter={props.filter}
      code={`<For each={stages()}>
  {(stage) => (
    <div class="flex justify-center rounded-md bg-bg-surface-2/60 p-1">
      <div class="h-5 rounded" style={{ width: \`\${Math.round((stage.count / top()) * 100)}%\`, "background-color": stage.color }} />
    </div>
  )}
</For>`}
    >
      <div class="flex flex-col gap-3">
        <For each={stages()}>
          {(stage, i) => {
            const pct = () => Math.round((stage.count / top()) * 100);
            return (
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-text-primary">
                    {i() + 1}. {stage.label}
                  </span>
                  <span class="font-mono text-[11px] text-text-secondary tabular-nums">
                    {stage.count.toLocaleString()} ({pct()}%)
                  </span>
                </div>
                <div class="flex justify-center rounded-md bg-bg-surface-2/60 p-1">
                  <div
                    class="h-5 rounded transition-all duration-500"
                    style={{ width: `${pct()}%`, "background-color": stage.color }}
                  />
                </div>
              </div>
            );
          }}
        </For>
      </div>
    </GraphCard>
  );
}

/* 11. Sparkline KPI Strip */
function SparklineStrip(props: { seed: number; filter: GraphCategory }) {
  const cards = createMemo(() => [
    {
      label: "P95 Latency",
      value: `${14 + (props.seed % 7)}ms`,
      delta: "-12.4%",
      color: PALETTE[0],
      pts: [24, 22, 26, 20, 18, 19, 15, 14 + (props.seed % 5)],
    },
    {
      label: "Throughput",
      value: `${(4.2 + (props.seed % 5) * 0.3).toFixed(1)}k/s`,
      delta: "+18.2%",
      color: PALETTE[1],
      pts: [18, 22, 20, 26, 29, 31, 34, 36 + (props.seed % 4)],
    },
    {
      label: "Memory Footprint",
      value: `${42 + (props.seed % 9)} MB`,
      delta: "-3.1%",
      color: PALETTE[3],
      pts: [48, 47, 46, 49, 45, 44, 43, 42 + (props.seed % 4)],
    },
    {
      label: "Error Rate",
      value: "0.02%",
      delta: "-0.01%",
      color: PALETTE[5],
      pts: [8, 6, 7, 5, 4, 4, 3, 2],
    },
  ]);

  return (
    <GraphCard
      title="Sparkline KPI Strip"
      subtitle="Compact inline trend sparklines for live latency, throughput, memory, and errors."
      badge="Sparkline"
      category="KPI"
      activeFilter={props.filter}
      span="full"
      code={`<svg width="110" height="34" viewBox="0 0 110 34">
  <path d={buildSmoothPath(mapped)} fill="none" stroke={card.color} stroke-width="2" stroke-linecap="round" />
</svg>`}
    >
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <For each={cards()}>
          {(card) => {
            const max = Math.max(...card.pts);
            const min = Math.min(...card.pts);
            const span = Math.max(max - min, 1);
            const mapped = card.pts.map((v, i) => ({
              x: (i / (card.pts.length - 1)) * 110,
              y: 28 - ((v - min) / span) * 22,
            }));
            const path = buildSmoothPath(mapped);
            return (
              <div class="flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-lg border border-border-subtle bg-bg-surface-2/40 p-3.5">
                <div class="min-w-0">
                  <div class="truncate text-[11px] font-medium text-text-tertiary">{card.label}</div>
                  <div class="mt-0.5 font-mono text-lg font-bold text-text-primary tabular-nums">{card.value}</div>
                  <div class="mt-0.5 font-mono text-[10px] text-emerald-500">{card.delta}</div>
                </div>
                <svg viewBox="0 0 110 34" class="h-8 w-20 shrink-0 sm:w-24">
                  <path d={path} fill="none" stroke={card.color} stroke-width="2" stroke-linecap="round" />
                </svg>
              </div>
            );
          }}
        </For>
      </div>
    </GraphCard>
  );
}

/* 12. Animated Circular Ring Buffer Chart */
function RingBufferChartCard(props: { filter: GraphCategory }) {
  const CAPACITY = 16;
  const [slots, setSlots] = createSignal<number[]>([
    42, 58, 63, 49, 75, 81, 68, 54, 47, 61, 72, 86, 64, 52, 69, 77,
  ]);
  const [head, setHead] = createSignal(15);
  const [streaming, setStreaming] = createSignal(true);

  const pushSample = (val?: number) => {
    const nextHead = (head() + 1) % CAPACITY;
    const prevVal = slots()[head()] ?? 55;
    const nextVal = val ?? Math.max(15, Math.min(95, prevVal + Math.round((Math.random() - 0.48) * 28)));
    setSlots((prev) => prev.map((v, i) => (i === nextHead ? nextVal : v)));
    setHead(nextHead);
  };

  onSettled(() => {
    const timer = setInterval(() => {
      if (streaming()) pushSample();
    }, 650);
    return () => clearInterval(timer);
  });

  const cx = 85;
  const cy = 85;

  return (
    <GraphCard
      title="Circular Ring Buffer"
      subtitle="Fixed-capacity circular buffer with animated write-head pointer and live bar slots."
      badge="Ring Buffer"
      category="Time Series"
      activeFilter={props.filter}
      code={`const CAPACITY = 16;
const nextHead = (head() + 1) % CAPACITY;
setSlots((prev) => prev.map((v, i) => (i === nextHead ? nextVal : v)));
setHead(nextHead);`}
      controls={
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => pushSample()}
            class="rounded-md border border-border bg-bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Push
          </button>
          <button
            type="button"
            onClick={() => setStreaming((v) => !v)}
            class="rounded-md border border-border bg-bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {streaming() ? "Pause" : "Stream"}
          </button>
        </div>
      }
    >
      <div class="flex flex-col items-center gap-5 sm:flex-row">
        <svg width="170" height="170" viewBox="0 0 170 170" class="shrink-0">
          <circle cx={cx} cy={cy} r="68" fill="none" stroke="currentColor" class="text-border-subtle" stroke-dasharray="2 4" />
          <For each={slots()}>
            {(val, i) => {
              const angle = () => (i() / CAPACITY) * Math.PI * 2 - Math.PI / 2;
              const innerR = 36;
              const len = () => 10 + (val / 100) * 28;
              const isHead = () => head() === i();
              return (
                <line
                  x1={cx + innerR * Math.cos(angle())}
                  y1={cy + innerR * Math.sin(angle())}
                  x2={cx + (innerR + len()) * Math.cos(angle())}
                  y2={cy + (innerR + len()) * Math.sin(angle())}
                  stroke={isHead() ? PALETTE[0] : PALETTE[1]}
                  stroke-width={isHead() ? "6" : "4.5"}
                  stroke-linecap="round"
                  opacity={isHead() ? 1 : 0.68}
                  class="transition-all duration-300 ease-out"
                />
              );
            }}
          </For>
          <text x={cx} y={cy - 2} text-anchor="middle" class="fill-text-primary font-mono text-sm font-bold">
            #{head()}
          </text>
          <text x={cx} y={cy + 12} text-anchor="middle" class="fill-text-tertiary font-mono text-[9px]">
            HEAD ({slots()[head()]})
          </text>
        </svg>

        <div class="flex w-full flex-col gap-2">
          <div class="flex h-24 items-end gap-1 rounded-lg border border-border-subtle bg-bg-base p-2.5">
            <For each={slots()}>
              {(val, i) => (
                <div class="flex flex-1 flex-col items-center justify-end h-full">
                  <div
                    class="w-full rounded-t transition-all duration-300 ease-out"
                    style={{
                      height: `${val}%`,
                      "background-color": head() === i() ? PALETTE[0] : PALETTE[1],
                      opacity: head() === i() ? 1 : 0.55,
                    }}
                  />
                </div>
              )}
            </For>
          </div>
          <div class="flex items-center justify-between font-mono text-[10px] text-text-tertiary">
            <span>Capacity: {CAPACITY} slots</span>
            <span>Latest: {slots()[head()]}%</span>
          </div>
        </div>
      </div>
    </GraphCard>
  );
}

/* 13. Debounced Signal vs Live Input Graph */
function DebouncedChartCard(props: { filter: GraphCategory }) {
  const [rawInput, setRawInput] = createSignal(52);
  const debouncedInput = createDebounced(() => rawInput(), 360);
  const [samples, setSamples] = createSignal<{ raw: number; debounced: number }[]>(
    Array.from({ length: 32 }, () => ({ raw: 52, debounced: 52 }))
  );
  const [debouncedCommits, setDebouncedCommits] = createSignal(0);

  createEffect(
    () => debouncedInput(),
    () => {
      setDebouncedCommits((c) => c + 1);
    },
    { defer: true }
  );

  onSettled(() => {
    const timer = setInterval(() => {
      setSamples((prev) => [...prev.slice(-31), { raw: rawInput(), debounced: debouncedInput() }]);
    }, 120);
    return () => clearInterval(timer);
  });

  const w = 520;
  const h = 150;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toPath = (pick: (s: { raw: number; debounced: number }) => number) =>
    samples()
      .map((s, i) => {
        const x = padL + (i / Math.max(samples().length - 1, 1)) * plotW;
        const y = padT + plotH - (pick(s) / 100) * plotH;
        return `${i === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");

  return (
    <GraphCard
      title="Debounced Signal vs Live Input"
      subtitle="Plots raw slider bursts against createDebounced(..., 360ms) in real time."
      badge="Debounced"
      category="Time Series"
      activeFilter={props.filter}
      code={`import { createDebounced } from "../reactive/createDebounced";

const [raw, setRaw] = createSignal(52);
const debounced = createDebounced(() => raw(), 360);`}
      controls={
        <button
          type="button"
          onClick={() => setRawInput(10 + Math.round(Math.random() * 85))}
          class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
        >
          Burst Jump
        </button>
      }
    >
      <div class="flex flex-col gap-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-text-secondary shrink-0">Drag Live Input:</span>
          <input
            type="range"
            min="0"
            max="100"
            value={rawInput()}
            onInput={(e) => setRawInput(Number(e.currentTarget.value))}
            class="w-full accent-primary-500 cursor-pointer"
          />
          <span class="w-10 text-right font-mono text-xs font-semibold text-text-primary tabular-nums">
            {rawInput()}
          </span>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} class="w-full overflow-visible rounded-lg border border-border-subtle bg-bg-base p-2">
          <For each={[0, 50, 100]}>
            {(tick) => {
              const y = padT + plotH - (tick / 100) * plotH;
              return (
                <g>
                  <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="currentColor" class="text-border-subtle" stroke-dasharray="3 3" />
                  <text x={padL - 6} y={y + 3} text-anchor="end" class="fill-text-tertiary font-mono text-[9px]">
                    {tick}
                  </text>
                </g>
              );
            }}
          </For>

          <path d={toPath((s) => s.raw)} fill="none" stroke={PALETTE[2]} stroke-width="1.75" stroke-dasharray="4 3" />
          <path d={toPath((s) => s.debounced)} fill="none" stroke={PALETTE[0]} stroke-width="2.5" stroke-linecap="round" />
        </svg>

        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-4 text-text-secondary">
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full" style={{ "background-color": PALETTE[2] }} />
              Raw: <strong class="font-mono text-text-primary">{rawInput()}</strong>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full" style={{ "background-color": PALETTE[0] }} />
              Debounced (360ms): <strong class="font-mono text-text-primary">{debouncedInput()}</strong>
            </span>
          </div>
          <span class="font-mono text-[11px] text-text-tertiary">
            Debounced commits: {debouncedCommits()}
          </span>
        </div>
      </div>
    </GraphCard>
  );
}

export function GraphsGallery() {
  const [filter, setFilter] = createSignal<GraphCategory>("All");
  const [seed, setSeed] = createSignal(1);

  return (
    <div ref={motionEnter()} class="min-h-full w-full">
      <Title>Graphs &amp; Charts — solidUI</Title>

      <div class="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
        <header class="mb-7 flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 flex-1">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-500">
                Data Visualization
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] text-text-tertiary">
                13 Chart Types · Zero-Dependency SVG
              </span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Graphs &amp; Charts Gallery
            </h1>
            <p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Interactive Solid 2.0 SVG visualizations across time-series, comparison, distribution, correlation, and KPI rings.
            </p>
          </div>

          <button
            type="button"
            ref={motionPress()}
            onClick={() => setSeed((s) => s + 1)}
            class="inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer transition-colors"
          >
            Randomize Dataset
          </button>
        </header>

        <div class="mb-6 flex flex-wrap items-center gap-1.5">
          <For each={CATEGORIES}>
            {(cat) => (
              <button
                type="button"
                onClick={() => setFilter(cat)}
                class={[
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  filter() === cat
                    ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                    : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary",
                ]}
              >
                {cat}
              </button>
            )}
          </For>
        </div>

        <div class="grid gap-5 lg:grid-cols-2">
          <SparklineStrip seed={seed()} filter={filter()} />
          <LineChartCard seed={seed()} filter={filter()} />
          <AreaChartCard seed={seed()} filter={filter()} />
          <BarChartCard seed={seed()} filter={filter()} />
          <HorizontalBarCard seed={seed()} filter={filter()} />
          <DonutChartCard seed={seed()} filter={filter()} />
          <RadarChartCard seed={seed()} filter={filter()} />
          <ScatterChartCard seed={seed()} filter={filter()} />
          <HeatmapCard seed={seed()} filter={filter()} />
          <RadialGaugeCard seed={seed()} filter={filter()} />
          <FunnelChartCard seed={seed()} filter={filter()} />
          <RingBufferChartCard filter={filter()} />
          <DebouncedChartCard filter={filter()} />
        </div>
      </div>
    </div>
  );
}
