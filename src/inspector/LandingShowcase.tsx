import { Title } from "@solidjs/meta";
import { animate } from "motion";
import { createEffect, createSignal, For, Match, onSettled, Show, Switch } from "solid-js";
import { Avatar } from "../components/_common/avatar";
import { SolidUILogo } from "../components/_icons/solidUILogo";
import { createOutsideClick } from "../reactive/createOutsideClick";
import { motionEnter, motionHoverLift, motionPress } from "../utils/motion";
import { ThemeModeToggle } from "./ThemeControls";

type NavMenuKey = "overview" | "realtime" | "graphs" | "motion" | "skills";

interface NavDropdownData {
  key: NavMenuKey;
  label: string;
  eyebrow: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  metric: string;
  surfaceClass: string;
  badgeClass: string;
  ctaClass: string;
  dotClass: string;
  links: { title: string; desc: string; href: string; badge: string }[];
}

const NAV_MENUS: NavDropdownData[] = [
  {
    key: "overview",
    label: "Overview",
    eyebrow: "SOLID 2.0 UI KIT",
    description: "71+ accessible components, Formisch + Valibot forms, AI Elements, and Wasm compute widgets.",
    ctaLabel: "Open Component Catalog",
    ctaHref: "/overview",
    metric: "71 components",
    surfaceClass: "bg-gradient-to-br from-indigo-500/[0.08] via-bg-surface-2 to-bg-surface",
    badgeClass: "border-indigo-500/25 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300",
    ctaClass: "text-indigo-600 dark:text-indigo-300",
    dotClass: "bg-indigo-500",
    links: [
      { title: "Component Catalog", desc: "Browse all inputs, overlays, tables & avatars.", href: "/overview", badge: "71" },
      { title: "AI Elements", desc: "PromptInput, InlineCitation, and AI message UI.", href: "/components/ai-message", badge: "AI" },
      { title: "WebAssembly Kernels", desc: "Reactive createWasm() compute benchmarks.", href: "/components/wasm", badge: "Wasm" },
      { title: "MCP Configurator", desc: "Zero-dependency JSON-RPC 2.0 stdio server.", href: "/mcp", badge: "MCP" },
    ],
  },
  {
    key: "realtime",
    label: "Realtime",
    eyebrow: "SOLID REALTIME ENGINE",
    description: "WebSocket RPCs, live streams with replay buffers, collaborative rooms, locks, and offline queues.",
    ctaLabel: "Explore 20 Primitives",
    ctaHref: "/realtime",
    metric: "20 primitives",
    surfaceClass: "bg-gradient-to-br from-emerald-500/[0.09] via-bg-surface-2 to-bg-surface",
    badgeClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    ctaClass: "text-emerald-600 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
    links: [
      { title: "Live Reactive Stream", desc: "Monotonic seq, map() & delta replaySince().", href: "/realtime/live-stream", badge: "Stream" },
      { title: "Collaborative Room", desc: "Presence, live pointer cursors & room chat.", href: "/realtime/live-room", badge: "Collab" },
      { title: "Leader Election & Locks", desc: "Heartbeat leases, cron & advisory mutexes.", href: "/realtime/live-leader", badge: "Cluster" },
      { title: "Offline Queue & Dedup", desc: "Auto-flush offline mutations & SHA-256 dedup.", href: "/realtime/live-offline-queue", badge: "Sync" },
    ],
  },
  {
    key: "graphs",
    label: "Graphs",
    eyebrow: "DATA VISUALIZATION",
    description: "13 zero-dependency SVG visualizations with Preview | Code tabs and live animations.",
    ctaLabel: "Open Graphs Gallery",
    ctaHref: "/graphs",
    metric: "13 SVG charts",
    surfaceClass: "bg-gradient-to-br from-amber-500/[0.09] via-bg-surface-2 to-bg-surface",
    badgeClass: "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-300",
    ctaClass: "text-amber-600 dark:text-amber-300",
    dotClass: "bg-amber-500",
    links: [
      { title: "Line, Area & Bar Charts", desc: "Interactive hover tooltips & grouped/stacked modes.", href: "/graphs", badge: "Series" },
      { title: "Circular Ring Buffer", desc: "16-slot animated ring buffer with live HEAD pointer.", href: "/graphs", badge: "Live" },
      { title: "Debounced Signal Plot", desc: "Real-time raw bursts vs createDebounced() curve.", href: "/graphs", badge: "Hook" },
      { title: "Pie, Radar & Heatmap", desc: "Proportional rings, spider polygons & activity grid.", href: "/graphs", badge: "SVG" },
    ],
  },
  {
    key: "motion",
    label: "Motion",
    eyebrow: "MOTION & VIEW TRANSITIONS",
    description: "17 interactive physics, easing, stagger, View Transition API morphing, and page transitions.",
    ctaLabel: "Open Motion Lab",
    ctaHref: "/motion",
    metric: "17 demos",
    surfaceClass: "bg-gradient-to-br from-violet-500/[0.09] via-bg-surface-2 to-bg-surface",
    badgeClass: "border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-300",
    ctaClass: "text-violet-600 dark:text-violet-300",
    dotClass: "bg-violet-500",
    links: [
      { title: "Spring & Easing Lab", desc: "Tune stiffness, damping, mass & cubic-bezier.", href: "/motion", badge: "Physics" },
      { title: "View Transition API", desc: "Native document.startViewTransition() card morphing.", href: "/motion", badge: "Web API" },
      { title: "Page Transitions", desc: "Compare ::view-transition(vt-page) vs Motion slide.", href: "/motion", badge: "Route" },
      { title: "Performance Speed Lab", desc: "Live FCP, LCP, CLS, INP & mount benchmarks.", href: "/performance", badge: "Vitals" },
    ],
  },
  {
    key: "skills",
    label: "Skills",
    eyebrow: "PLAYBOOKS & SSG DOCS",
    description: "16 AI agent skill playbooks and static Markdown guides prerendered across 120 SSG routes.",
    ctaLabel: "Browse All Skills",
    ctaHref: "/skills",
    metric: "16 skills",
    surfaceClass: "bg-gradient-to-br from-sky-500/[0.09] via-bg-surface-2 to-bg-surface",
    badgeClass: "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-300",
    ctaClass: "text-sky-600 dark:text-sky-300",
    dotClass: "bg-sky-500",
    links: [
      { title: "Skills & Guides Catalog", desc: "Filterable cards for every solidui-* playbook.", href: "/skills", badge: "16" },
      { title: "Solid Realtime Skill", desc: "Complete guide to all 20 realtime primitives.", href: "/skills/solidui-realtime", badge: "WS" },
      { title: "Responsiveness & Devices", desc: "320px–1440px+ viewport breakdown & overflow rules.", href: "/skills/solidui-responsive", badge: "UI" },
      { title: "SSG Content Guides", desc: "Static Markdown documentation in content/guides/.", href: "/guides", badge: "SSG" },
    ],
  },
];

const PIPELINE_STEPS = [
  { label: "Tokens & Theme", status: "SYNCED", dark: false },
  { label: "120 SSG Routes", status: "PRERENDERED", dark: false },
  { label: "Realtime Socket", status: "CONNECTED", dark: true },
] as const;

const PROCESS_ROWS = [
  {
    phase: "STEP 01",
    title: "Design Tokens",
    desc: "Centralized CSS variables across light/dark modes and 7 curated presets. Outcome: consistent contrast everywhere.",
  },
  {
    phase: "STEP 02",
    title: "Solid 2.0 Primitives",
    desc: "70+ accessible components with fine-grained signals, Formisch + Valibot forms, and AI Elements.",
  },
  {
    phase: "STEP 03",
    title: "Realtime & Motion",
    desc: "20 WebSocket/BroadcastChannel primitives paired with spring physics and View Transition API morphing.",
  },
  {
    phase: "STEP 04",
    title: "Speed Lab & SSG",
    desc: "Live Core Web Vitals telemetry, Wasm benchmarks, and static Markdown prerendering out of the box.",
  },
] as const;

const PIXEL_WAVE_HEIGHTS = [7, 6, 5, 4, 3, 2, 2, 1, 2, 2, 3, 4, 5, 6, 7, 8] as const;

const PIXEL_WAVE_CELLS = PIXEL_WAVE_HEIGHTS.flatMap((h, col) => {
  const cells: { x: number; y: number; opacity: number }[] = [];
  for (let i = 0; i < h; i++) {
    const row = 11 - i;
    // Checkerboard dither near the crest, denser near the bottom
    if (i === h - 1 && (col + row) % 2 === 1) continue;
    const depth = (h - i) / 8;
    const opacity = Number((0.03 + depth * 0.11).toFixed(3));
    cells.push({ x: col * 20, y: row * 20, opacity });
  }
  return cells;
});

function SteppedPixelWave(props: { colorClass?: string; opacityScale?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 240"
      preserveAspectRatio="xMidYMax slice"
      class={["pointer-events-none absolute inset-0 h-full w-full", props.colorClass ?? "text-text-primary"]}
    >
      <For each={PIXEL_WAVE_CELLS}>
        {(cell) => (
          <rect
            x={cell.x}
            y={cell.y}
            width="20"
            height="20"
            fill="currentColor"
            fill-opacity={Math.min(0.28, Number((cell.opacity * (props.opacityScale ?? 1)).toFixed(3)))}
          />
        )}
      </For>
    </svg>
  );
}

function SolidUISteppedPixelPattern() {
  return <SteppedPixelWave colorClass="text-[#4f88c6]" opacityScale={1.55} />;
}

function NavOverviewPattern() {
  return <SteppedPixelWave colorClass="text-indigo-500" opacityScale={1.45} />;
}

function NavRealtimePattern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 220"
      preserveAspectRatio="xMaxYMax slice"
      class="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="rt-aura" cx="80%" cy="80%" r="75%">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.22" />
          <stop offset="65%" stop-color="#10b981" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#10b981" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="220" fill="url(#rt-aura)" />
      {/* Signal pulse wave */}
      <path
        d="M0 164 L68 164 L88 134 L106 184 L126 116 L146 174 L164 150 L280 150"
        fill="none"
        stroke="#10b981"
        stroke-opacity="0.32"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M0 186 L95 186 L112 168 L130 198 L148 156 L166 186 L280 186"
        fill="none"
        stroke="#10b981"
        stroke-opacity="0.16"
        stroke-width="1"
      />
      {/* Broadcast nodes */}
      <circle cx="222" cy="54" r="24" fill="none" stroke="#10b981" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="3 3" />
      <circle cx="222" cy="54" r="44" fill="none" stroke="#10b981" stroke-opacity="0.12" stroke-width="1" />
      <circle cx="222" cy="54" r="4" fill="#10b981" fill-opacity="0.55" />
      <circle cx="126" cy="116" r="3" fill="#10b981" fill-opacity="0.65" />
    </svg>
  );
}

function NavGraphsPattern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 220"
      preserveAspectRatio="xMaxYMax slice"
      class="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern id="graphs-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" stroke-width="0.6" class="text-border-strong/25" />
        </pattern>
        <radialGradient id="graphs-aura" cx="85%" cy="85%" r="75%">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.22" />
          <stop offset="65%" stop-color="#f59e0b" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="220" fill="url(#graphs-grid)" />
      <rect width="280" height="220" fill="url(#graphs-aura)" />
      {/* Subtle bar columns */}
      <rect x="132" y="156" width="16" height="64" rx="3" fill="#f59e0b" fill-opacity="0.12" />
      <rect x="158" y="132" width="16" height="88" rx="3" fill="#f59e0b" fill-opacity="0.16" />
      <rect x="184" y="106" width="16" height="114" rx="3" fill="#f59e0b" fill-opacity="0.2" />
      <rect x="210" y="124" width="16" height="96" rx="3" fill="#f59e0b" fill-opacity="0.14" />
      <rect x="236" y="84" width="16" height="136" rx="3" fill="#f59e0b" fill-opacity="0.24" />
      {/* Trend curve */}
      <path
        d="M110 184 Q 150 154, 184 128 T 256 72"
        fill="none"
        stroke="#f59e0b"
        stroke-opacity="0.45"
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <circle cx="192" cy="122" r="3" fill="#f59e0b" fill-opacity="0.7" />
      <circle cx="244" cy="80" r="3.5" fill="#f59e0b" fill-opacity="0.8" />
    </svg>
  );
}

function NavMotionPattern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 220"
      preserveAspectRatio="xMaxYMax slice"
      class="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id="motion-aura" cx="85%" cy="75%" r="75%">
          <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.22" />
          <stop offset="65%" stop-color="#8b5cf6" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="220" fill="url(#motion-aura)" />
      {/* Spring trajectory curves */}
      <path
        d="M24 190 C 86 190, 96 64, 152 104 C 194 134, 210 62, 264 78"
        fill="none"
        stroke="#8b5cf6"
        stroke-opacity="0.35"
        stroke-width="1.5"
      />
      <path
        d="M44 205 C 106 205, 118 92, 174 126 C 216 150, 224 94, 274 102"
        fill="none"
        stroke="#8b5cf6"
        stroke-opacity="0.18"
        stroke-width="1"
        stroke-dasharray="4 4"
      />
      {/* Staggered floating motion frames */}
      <rect x="174" y="132" width="44" height="32" rx="8" fill="none" stroke="#8b5cf6" stroke-opacity="0.25" stroke-width="1" />
      <rect x="198" y="114" width="44" height="32" rx="8" fill="none" stroke="#8b5cf6" stroke-opacity="0.35" stroke-width="1" />
      <rect x="222" y="96" width="44" height="32" rx="8" fill="#8b5cf6" fill-opacity="0.1" stroke="#8b5cf6" stroke-opacity="0.45" stroke-width="1" />
    </svg>
  );
}

function NavSkillsPattern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 220"
      preserveAspectRatio="xMaxYMax slice"
      class="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern id="skills-diag" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="18" stroke="#0ea5e9" stroke-opacity="0.12" stroke-width="1" />
        </pattern>
        <radialGradient id="skills-aura" cx="85%" cy="80%" r="75%">
          <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.2" />
          <stop offset="65%" stop-color="#0ea5e9" stop-opacity="0.04" />
          <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="280" height="220" fill="url(#skills-diag)" />
      <rect width="280" height="220" fill="url(#skills-aura)" />
      {/* Stacked playbook cards */}
      <rect x="148" y="140" width="108" height="58" rx="10" fill="none" stroke="#0ea5e9" stroke-opacity="0.25" stroke-width="1" />
      <rect x="164" y="122" width="104" height="58" rx="10" fill="#0ea5e9" fill-opacity="0.08" stroke="#0ea5e9" stroke-opacity="0.35" stroke-width="1" />
      <line x1="178" y1="140" x2="230" y2="140" stroke="#0ea5e9" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round" />
      <line x1="178" y1="152" x2="248" y2="152" stroke="#0ea5e9" stroke-opacity="0.28" stroke-width="1.5" stroke-linecap="round" />
      <line x1="178" y1="162" x2="218" y2="162" stroke="#0ea5e9" stroke-opacity="0.22" stroke-width="1.5" stroke-linecap="round" />
    </svg>
  );
}

function NavCardPattern(props: { kind: NavMenuKey }) {
  return (
    <Switch fallback={<NavOverviewPattern />}>
      <Match when={props.kind === "overview"}>
        <NavOverviewPattern />
      </Match>
      <Match when={props.kind === "realtime"}>
        <NavRealtimePattern />
      </Match>
      <Match when={props.kind === "graphs"}>
        <NavGraphsPattern />
      </Match>
      <Match when={props.kind === "motion"}>
        <NavMotionPattern />
      </Match>
      <Match when={props.kind === "skills"}>
        <NavSkillsPattern />
      </Match>
    </Switch>
  );
}

export function LandingShowcase() {
  const [acknowledged, setAcknowledged] = createSignal(false);
  const [activeMenu, setActiveMenu] = createSignal<NavMenuKey | null>(null);
  let headerRef: HTMLElement | undefined;
  let dropdownRef: HTMLDivElement | undefined;
  let contentRef: HTMLDivElement | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  let prevIndex = -1;

  const activeData = () => NAV_MENUS.find((m) => m.key === activeMenu());

  const openMenu = (key: NavMenuKey) => {
    if (closeTimer) clearTimeout(closeTimer);
    setActiveMenu(key);
  };

  const scheduleClose = () => {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      setActiveMenu(null);
      prevIndex = -1;
    }, 140);
  };

  const cancelClose = () => {
    if (closeTimer) clearTimeout(closeTimer);
  };

  createOutsideClick(
    () => activeMenu() !== null,
    () => headerRef,
    () => dropdownRef,
    () => setActiveMenu(null)
  );

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMenu(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      if (closeTimer) clearTimeout(closeTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  });

  // Animate the shared dropdown shell once on initial open
  createEffect(
    () => activeMenu() !== null,
    (isOpen) => {
      if (!isOpen || !dropdownRef) return;
      const anim = animate(
        dropdownRef,
        { opacity: [0, 1], y: [-8, 0], scale: [0.985, 1] },
        { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
      );
      return () => anim.stop();
    }
  );

  // Slide only the inner content when switching between nav items
  createEffect(
    () => activeMenu(),
    (menu) => {
      if (!menu) return;
      const nextIndex = NAV_MENUS.findIndex((m) => m.key === menu);
      const dir = prevIndex === -1 ? 0 : nextIndex > prevIndex ? 1 : -1;
      prevIndex = nextIndex;
      if (!contentRef || dir === 0) return;
      const anim = animate(
        contentRef,
        { opacity: [0.35, 1], x: [dir * 16, 0] },
        { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
      );
      return () => anim.stop();
    }
  );

  const toggleMenu = (key: NavMenuKey) => {
    if (closeTimer) clearTimeout(closeTimer);
    setActiveMenu((prev) => (prev === key ? null : key));
  };

  return (
    <div ref={motionEnter()} class="min-h-full w-full bg-bg-base text-text-primary">
      <Title>solidUI — Solid 2.0 UI Kit &amp; Realtime Engine</Title>

      <div class="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Centered Editorial Navbar with Shared Hover Mega-Menu */}
        <header
          ref={headerRef}
          onMouseLeave={scheduleClose}
          onMouseEnter={cancelClose}
          class="relative z-30 mb-12 border-b border-border-subtle pb-4"
        >
          <div class="flex items-center justify-between gap-4">
            <a
              href="/"
              class="flex shrink-0 items-center gap-2.5 text-base font-bold tracking-tight text-text-primary no-underline hover:no-underline"
            >
              <SolidUILogo size={24} />
              <span>
                solid<span class="text-[#2c4f7c] dark:text-[#76b3e1]">UI</span>
              </span>
            </a>

            {/* Centered Nav Items */}
            <nav
              aria-label="Landing navigation"
              class="hidden items-center justify-center gap-1 md:flex"
            >
              <For each={NAV_MENUS}>
                {(item) => {
                  const isOpen = () => activeMenu() === item.key;
                  return (
                    <button
                      type="button"
                      onMouseEnter={() => openMenu(item.key)}
                      onFocus={() => openMenu(item.key)}
                      onClick={() => toggleMenu(item.key)}
                      aria-expanded={isOpen() ? "true" : "false"}
                      class={[
                        "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        isOpen()
                          ? "bg-bg-surface-2 text-text-primary"
                          : "text-text-secondary hover:bg-bg-surface-2/60 hover:text-text-primary",
                      ]}
                    >
                      <span>{item.label}</span>
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class={[
                          "transition-transform duration-200",
                          isOpen() ? "rotate-180" : "",
                        ]}
                        aria-hidden="true"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  );
                }}
              </For>
            </nav>

            <div class="flex shrink-0 items-center gap-2">
              <ThemeModeToggle />
              <a
                ref={motionPress()}
                href="https://github.com/ssshashank/SolidUI"
                target="_blank"
                rel="noreferrer"
                class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-text-primary px-3.5 py-1.5 text-xs font-medium text-bg-base no-underline transition-opacity hover:opacity-90 hover:no-underline"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>GitHub</span>
              </a>
            </div>
          </div>

          {/* Single Persistent Dropdown Shell (only inner content swaps on hover) */}
          <Show when={activeMenu() !== null}>
            <div
              ref={dropdownRef}
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
              class="absolute left-1/2 top-full mt-3 w-full max-w-[820px] -translate-x-1/2 overflow-hidden rounded-2xl border border-border/75 bg-bg-surface shadow-[0_4px_14px_-4px_rgba(0,0,0,0.06)] dark:shadow-[0_6px_18px_-4px_rgba(0,0,0,0.28)]"
            >
              <Show when={activeData()}>
                {(menu) => (
                  <div ref={contentRef} class="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
                  {/* Left: Sub-links & Details */}
                  <div class="p-5">
                    <div class="mb-3 flex items-center justify-between gap-2">
                      <span class="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                        <span class={["h-1.5 w-1.5 rounded-full", menu().dotClass]} />
                        {menu().eyebrow}
                      </span>
                      <span class={["rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium", menu().badgeClass]}>
                        {menu().metric}
                      </span>
                    </div>
                    <p class="mb-4 text-xs leading-relaxed text-text-secondary">
                      {menu().description}
                    </p>
                    <div class="grid gap-1.5 sm:grid-cols-2">
                      <For each={menu().links}>
                        {(link) => (
                          <a
                            href={link.href}
                            onClick={() => setActiveMenu(null)}
                            class="group flex flex-col justify-between rounded-xl border border-transparent p-2.5 no-underline transition-colors hover:border-border-subtle hover:bg-bg-surface-2 hover:no-underline"
                          >
                            <div class="flex items-center justify-between gap-2">
                              <span class="truncate text-xs font-semibold text-text-primary">
                                {link.title}
                              </span>
                              <span class="shrink-0 rounded bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[9px] text-text-tertiary group-hover:bg-bg-base">
                                {link.badge}
                              </span>
                            </div>
                            <span class="mt-1 line-clamp-2 text-[11px] leading-snug text-text-secondary">
                              {link.desc}
                            </span>
                          </a>
                        )}
                      </For>
                    </div>
                  </div>

                  {/* Right: Featured Card with Unique Pattern & Color per Nav Section */}
                  <div
                    class={[
                      "relative flex min-h-[220px] flex-col justify-between overflow-hidden border-t border-border-subtle p-5 text-text-primary md:border-t-0 md:border-l",
                      menu().surfaceClass,
                    ]}
                  >
                    <NavCardPattern kind={menu().key} />
                    <div class="relative z-10">
                      <span
                        class={[
                          "inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                          menu().badgeClass,
                        ]}
                      >
                        solidui/{menu().key}
                      </span>
                      <h3 class="mt-3 text-base font-semibold tracking-tight text-text-primary">
                        {menu().label} Explorer
                      </h3>
                      <p class="mt-1 text-xs leading-relaxed text-text-secondary">
                        {menu().description}
                      </p>
                    </div>
                    <a
                      href={menu().ctaHref}
                      onClick={() => setActiveMenu(null)}
                      class={[
                        "relative z-10 mt-4 inline-flex items-center gap-1.5 text-xs font-semibold no-underline hover:underline",
                        menu().ctaClass,
                      ]}
                    >
                      {menu().ctaLabel} →
                    </a>
                  </div>
                </div>
              )}
            </Show>
            </div>
          </Show>
        </header>

        {/* Centered Hero */}
        <section class="mx-auto mb-12 max-w-2xl text-center">
          <div class="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#4f88c6]/30 bg-[#4f88c6]/10 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-widest text-[#2c4f7c] dark:border-[#76b3e1]/30 dark:bg-[#4f88c6]/15 dark:text-[#76b3e1]">
            <span class="h-1.5 w-1.5 rounded-full bg-[#4f88c6] dark:bg-[#76b3e1]" />
            Solid 2.0 · Design System
          </div>

          <h1 class="mx-auto text-center text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl sm:leading-[1.12]">
            When speed matters,
            <br />
            interfaces{" "}
            <span class="font-serif italic font-normal text-primary-500">feel</span>{" "}
            effortless
          </h1>

          <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              ref={motionPress()}
              href="/overview"
              class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-text-primary px-5 py-2 text-xs font-medium text-bg-base no-underline transition-opacity hover:opacity-90 hover:no-underline"
            >
              Browse Components →
            </a>
            <a
              ref={motionPress()}
              href="/realtime"
              class="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-border bg-bg-surface px-5 py-2 text-xs font-medium text-text-primary no-underline transition-colors hover:border-border-strong hover:bg-bg-surface-2 hover:no-underline"
            >
              Open Realtime Lab
            </a>
          </div>

          <div class="mt-7 flex flex-col items-center gap-2">
            <Avatar.Group>
              <Avatar.Root>
                <Avatar.Container style="ring-2 ring-bg-base">
                  <Avatar.Fallback text="Shekhar Sharma" />
                </Avatar.Container>
              </Avatar.Root>
              <Avatar.Root>
                <Avatar.Container style="ring-2 ring-bg-base">
                  <Avatar.Fallback text="Solid UI" />
                </Avatar.Container>
              </Avatar.Root>
              <Avatar.Root>
                <Avatar.Container style="ring-2 ring-bg-base">
                  <Avatar.Fallback text="Alex Chen" />
                </Avatar.Container>
              </Avatar.Root>
              <Avatar.Root>
                <Avatar.Container style="ring-2 ring-bg-base">
                  <Avatar.Fallback text="Maya Rao" />
                </Avatar.Container>
              </Avatar.Root>
            </Avatar.Group>
            <p class="text-[11px] text-text-tertiary">
              Trusted by Solid 2.0 builders, AI agents &amp; product teams
            </p>
          </div>
        </section>

        {/* Asymmetric 4-Tile Bento Showcase */}
        <section class="mb-16 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Tall Feature Tile with Stepped Pixel Wave Background */}
          <div
            ref={motionHoverLift()}
            class="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-bg-surface p-6 text-text-primary lg:col-span-5 lg:row-span-2"
          >
            <SolidUISteppedPixelPattern />
            <div class="relative z-10 flex items-center justify-between gap-2">
              <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2.5 py-0.5 font-mono text-[10px] font-medium text-primary-600 dark:text-primary-300">
                OPEN SOURCE · SOLID 2.0
              </span>
              <span class="h-2 w-2 rounded-full bg-emerald-500" />
            </div>

            <div class="relative z-10 my-6 space-y-3">
              <div class="rounded-xl border border-border-subtle bg-bg-base/85 p-4 backdrop-blur-sm">
                <div class="mb-2 flex items-center justify-between text-[11px] text-text-secondary">
                  <span class="font-mono">Component Mount</span>
                  <span class="font-mono font-semibold text-emerald-500">2.4ms · 0 CLS</span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-bg-surface-2">
                  <div class="h-full w-4/5 rounded-full bg-primary-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="rounded-xl border border-border-subtle bg-bg-base/85 p-3.5 backdrop-blur-sm">
                  <div class="font-mono text-[10px] text-text-tertiary">SSG ROUTES</div>
                  <div class="mt-1 font-mono text-xl font-bold text-text-primary tabular-nums">120</div>
                </div>
                <div class="rounded-xl border border-border-subtle bg-bg-base/85 p-3.5 backdrop-blur-sm">
                  <div class="font-mono text-[10px] text-text-tertiary">REALTIME</div>
                  <div class="mt-1 font-mono text-xl font-bold text-text-primary tabular-nums">20</div>
                </div>
              </div>
            </div>

            <div class="relative z-10">
              <h2 class="text-base font-semibold text-text-primary">
                ssshashank/SolidUI
              </h2>
              <p class="mt-1 text-xs leading-relaxed text-text-secondary">
                Direct DOM bindings, Portaled overlays, and static Markdown prerendering without runtime clutter.
              </p>
            </div>
          </div>

          {/* Top-Middle Warm Gradient Status Pipeline */}
          <div
            ref={motionHoverLift()}
            class="flex flex-col justify-center gap-2.5 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-primary-500/20 p-5 lg:col-span-4"
          >
            <For each={PIPELINE_STEPS}>
              {(step) => (
                <div
                  class={[
                    "flex items-center justify-between gap-2 rounded-full border px-3.5 py-2 text-xs shadow-sm",
                    step.dark
                      ? "border-border-strong bg-zinc-900 text-zinc-100"
                      : "border-white/40 bg-white/85 text-zinc-900 dark:border-border-subtle dark:bg-bg-surface/90 dark:text-text-primary",
                  ]}
                >
                  <span class="truncate font-medium">{step.label}</span>
                  <span class="shrink-0 whitespace-nowrap font-mono text-[10px] opacity-75">
                    {step.status}
                  </span>
                </div>
              )}
            </For>
          </div>

          {/* Top-Right Stack & Architecture Details Card */}
          <div
            ref={motionHoverLift()}
            class="flex min-h-[160px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-bg-surface p-5 lg:col-span-3"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                Stack Specs
              </span>
              <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                v2.0
              </span>
            </div>

            <div class="my-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-secondary">Runtime</span>
                <span class="font-mono font-medium text-text-primary">Solid 2.0</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-secondary">Styling</span>
                <span class="font-mono font-medium text-text-primary">Tailwind v4</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-secondary">Forms</span>
                <span class="font-mono font-medium text-text-primary">Formisch</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-text-secondary">AI &amp; MCP</span>
                <span class="font-mono font-medium text-text-primary">16 Skills</span>
              </div>
            </div>

            <a
              href="/mcp"
              class="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-500 no-underline hover:underline"
            >
              MCP Setup →
            </a>
          </div>

          {/* Bottom-Right Wide Contrast Update Card */}
          <div class="flex items-center justify-center overflow-hidden rounded-2xl border border-border-strong bg-zinc-950 p-6 text-zinc-100 lg:col-span-7">
            <div class="w-full max-w-md rounded-xl border border-zinc-800 bg-white p-4 text-zinc-900 shadow-sm">
              <div class="mb-2 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <span>Realtime Sync Update</span>
                <span class="text-emerald-600">live</span>
              </div>
              <p class="text-xs leading-relaxed text-zinc-700">
                Your Solid 2.0 workspace built 120 SSG routes in 380ms with zero reactivity diagnostics.
              </p>
              <div class="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
                <span class="font-mono text-[10px] text-zinc-500">
                  {acknowledged() ? "✓ Synced with Speed Lab" : "SENT BY SOLIDUI ENGINE"}
                </span>
                <button
                  type="button"
                  onClick={() => setAcknowledged((v) => !v)}
                  class="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-zinc-800 cursor-pointer"
                >
                  {acknowledged() ? "Confirmed" : "Acknowledge"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Statement + 2-Column Workflow Section */}
        <section class="mb-10">
          <h2 class="mb-8 max-w-2xl text-xl font-medium leading-snug tracking-tight text-text-primary sm:text-2xl">
            We help engineering teams structure their UI around what actually needs to ship — clearly, calmly, and with intent.
          </h2>

          <div class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Visual Card */}
            <div class="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-bg-surface to-bg-surface-2 p-6 lg:col-span-5">
              <div class="mb-4 flex items-center justify-between">
                <span class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                  Unified Workflow
                </span>
                <span class="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-500">
                  Zero-Bloat
                </span>
              </div>
              <div class="space-y-3 rounded-xl border border-border-subtle bg-bg-base p-4">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-text-primary">MCP &amp; Agent Skills</span>
                  <span class="font-mono text-text-tertiary">16 playbooks</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-text-primary">SVG Graphs &amp; Charts</span>
                  <span class="font-mono text-text-tertiary">13 visualizations</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-medium text-text-primary">View Transition API</span>
                  <span class="font-mono text-text-tertiary">Native + Motion</span>
                </div>
              </div>
              <div class="mt-4 flex items-center justify-between text-xs text-text-secondary">
                <span>Ready for production</span>
                <a href="/guides" class="font-medium text-primary-500 no-underline hover:underline">
                  Read SSG Guides →
                </a>
              </div>
            </div>

            {/* Right 4-Row Process List */}
            <div class="divide-y divide-border-subtle border-y border-border-subtle lg:col-span-7">
              <For each={PROCESS_ROWS}>
                {(row) => (
                  <div class="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[180px_1fr] sm:gap-6">
                    <div>
                      <div class="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                        {row.phase}
                      </div>
                      <div class="mt-0.5 text-sm font-semibold text-text-primary">
                        {row.title}
                      </div>
                    </div>
                    <p class="text-xs leading-relaxed text-text-secondary">
                      {row.desc}
                    </p>
                  </div>
                )}
              </For>
            </div>
          </div>
        </section>

        {/* Simple Minimal Footer */}
        <footer class="mt-14 border-t border-border-subtle pt-8 pb-4">
          <div class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-center gap-2.5">
              <SolidUILogo size={16} />
              <span class="text-xs font-semibold text-text-primary">solidUI</span>
              <span class="text-xs text-text-tertiary">·</span>
              <span class="text-xs text-text-secondary">
                Solid 2.0 Design System &amp; Realtime Engine
              </span>
            </div>

            <nav aria-label="Footer navigation" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-secondary">
              <a href="/overview" class="no-underline hover:text-text-primary hover:no-underline">
                Overview
              </a>
              <a href="/realtime" class="no-underline hover:text-text-primary hover:no-underline">
                Realtime
              </a>
              <a href="/graphs" class="no-underline hover:text-text-primary hover:no-underline">
                Graphs
              </a>
              <a href="/motion" class="no-underline hover:text-text-primary hover:no-underline">
                Motion
              </a>
              <a href="/skills" class="no-underline hover:text-text-primary hover:no-underline">
                Skills
              </a>
              <a href="/mcp" class="no-underline hover:text-text-primary hover:no-underline">
                MCP
              </a>
              <a href="/guides" class="no-underline hover:text-text-primary hover:no-underline">
                Guides
              </a>
            </nav>
          </div>

          <div class="mt-6 flex flex-col gap-2 border-t border-border-subtle/60 pt-4 text-[11px] text-text-tertiary sm:flex-row sm:items-center sm:justify-between">
            <span>Built with Solid 2.0, Tailwind CSS v4 &amp; static Markdown SSG.</span>
            <a
              href="https://github.com/ssshashank/SolidUI"
              target="_blank"
              rel="noreferrer"
              class="font-mono text-text-secondary no-underline hover:text-text-primary hover:underline"
            >
              github.com/ssshashank/SolidUI ↗
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
