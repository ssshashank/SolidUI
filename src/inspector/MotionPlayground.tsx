import { animate } from "motion";
import { createMemo, createSignal, flush, For, onSettled, Show } from "solid-js";
import { Title } from "@solidjs/meta";
import { motionEnter, motionPop, motionPress } from "../utils/motion";
import { CodeBlock } from "./CodeBlock";

type SpringPreset = {
  label: string;
  stiffness: number;
  damping: number;
  mass: number;
};

const SPRING_PRESETS: SpringPreset[] = [
  { label: "Snappy", stiffness: 380, damping: 28, mass: 1 },
  { label: "Bouncy", stiffness: 320, damping: 12, mass: 1 },
  { label: "Gentle", stiffness: 160, damping: 22, mass: 1.2 },
  { label: "Heavy", stiffness: 220, damping: 30, mass: 2.2 },
];

type BezierPreset = {
  label: string;
  coords: [number, number, number, number];
};

const BEZIER_PRESETS: BezierPreset[] = [
  { label: "--ease-out", coords: [0.23, 1, 0.32, 1] },
  { label: "--ease-in-out", coords: [0.77, 0, 0.175, 1] },
  { label: "--ease-drawer", coords: [0.32, 0.72, 0, 1] },
  { label: "Linear", coords: [0, 0, 1, 1] },
];

function SliderControl(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <label class="flex flex-col gap-1 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="text-text-secondary">{props.label}</span>
        <span class="font-mono text-[11px] tabular-nums text-text-primary">
          {props.value}
          {props.unit ?? ""}
        </span>
      </div>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
        class="w-full accent-primary-500 cursor-pointer"
      />
    </label>
  );
}

export function MotionPlayground() {
  // 1. Spring Physics state
  const [stiffness, setStiffness] = createSignal(320);
  const [damping, setDamping] = createSignal(18);
  const [mass, setMass] = createSignal(1);
  const [springDelay, setSpringDelay] = createSignal(0);
  const [springMoved, setSpringMoved] = createSignal(false);
  let springBoxRef: HTMLDivElement | undefined;

  const triggerSpring = (nextState?: boolean) => {
    const target = nextState ?? !springMoved();
    setSpringMoved(target);
    if (!springBoxRef) return;
    animate(
      springBoxRef,
      {
        x: target ? 140 : 0,
        rotate: target ? 90 : 0,
        scale: target ? 1.08 : 1,
      },
      {
        type: "spring",
        stiffness: stiffness(),
        damping: damping(),
        mass: mass(),
        delay: springDelay(),
      }
    );
  };

  const springCode = createMemo(
    () => `animate(
  element,
  { x: ${springMoved() ? 140 : 0}, rotate: ${springMoved() ? 90 : 0}, scale: ${springMoved() ? 1.08 : 1} },
  {
    type: "spring",
    stiffness: ${stiffness()},
    damping: ${damping()},
    mass: ${mass()},
    delay: ${springDelay()},
  }
);`
  );

  // 2. Cubic-Bezier state
  const [x1, setX1] = createSignal(0.23);
  const [y1, setY1] = createSignal(1);
  const [x2, setX2] = createSignal(0.32);
  const [y2, setY2] = createSignal(1);
  const [duration, setDuration] = createSignal(0.45);
  const [bezierDelay, setBezierDelay] = createSignal(0);
  const [bezierMoved, setBezierMoved] = createSignal(false);
  let bezierBoxRef: HTMLDivElement | undefined;
  let linearBoxRef: HTMLDivElement | undefined;

  const triggerBezier = (nextState?: boolean) => {
    const target = nextState ?? !bezierMoved();
    setBezierMoved(target);
    const dest = target ? 160 : 0;
    if (bezierBoxRef) {
      animate(
        bezierBoxRef,
        { x: dest },
        {
          duration: duration(),
          delay: bezierDelay(),
          ease: [x1(), y1(), x2(), y2()],
        }
      );
    }
    if (linearBoxRef) {
      animate(
        linearBoxRef,
        { x: dest },
        {
          duration: duration(),
          delay: bezierDelay(),
          ease: [0, 0, 1, 1],
        }
      );
    }
  };

  const bezierSvgPath = createMemo(() => {
    const sx = 12;
    const sy = 88;
    const ex = 88;
    const ey = 12;
    const cx1 = sx + x1() * 76;
    const cy1 = sy - y1() * 76;
    const cx2 = sx + x2() * 76;
    const cy2 = sy - y2() * 76;
    return `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${ex} ${ey}`;
  });

  const bezierCode = createMemo(
    () => `animate(
  element,
  { x: ${bezierMoved() ? 160 : 0} },
  {
    duration: ${duration()},
    delay: ${bezierDelay()},
    ease: [${x1()}, ${y1()}, ${x2()}, ${y2()}],
  }
);`
  );

  // 3. Stagger & Delay Sequence state
  const [staggerStep, setStaggerStep] = createSignal(0.06);
  const [staggerDuration, setStaggerDuration] = createSignal(0.32);
  const [popKey, setPopKey] = createSignal(0);
  const staggerRefs: HTMLDivElement[] = [];

  // 5. Keyframe & Loop Choreography state
  type KeyframePresetId = "shake" | "float" | "pulse" | "spin";
  const [kfPreset, setKfPreset] = createSignal<KeyframePresetId>("shake");
  const [kfDuration, setKfDuration] = createSignal(0.65);
  const [kfLoop, setKfLoop] = createSignal(false);
  const [kfPlaying, setKfPlaying] = createSignal(false);
  let kfBoxRef: HTMLDivElement | undefined;
  let kfControls: ReturnType<typeof animate> | null = null;

  const stopKeyframe = () => {
    if (kfControls) {
      try {
        kfControls.stop();
      } catch {
        // Ignore
      }
      kfControls = null;
    }
    setKfPlaying(false);
  };

  const getKeyframesForPreset = (preset: KeyframePresetId) => {
    switch (preset) {
      case "shake":
        return { x: [0, -12, 12, -8, 8, -4, 4, 0] };
      case "float":
        return { y: [0, -12, 0, 6, 0], scale: [1, 1.03, 1, 0.99, 1] };
      case "pulse":
        return { scale: [1, 1.12, 0.96, 1.06, 1], opacity: [1, 0.85, 1, 0.9, 1] };
      case "spin":
        return { rotate: [0, 180, 360], scale: [1, 1.08, 1] };
    }
  };

  const playKeyframe = (overridePreset?: KeyframePresetId) => {
    const preset = overridePreset ?? kfPreset();
    stopKeyframe();
    if (!kfBoxRef) return;
    setKfPlaying(true);
    kfControls = animate(
      kfBoxRef,
      getKeyframesForPreset(preset),
      {
        duration: kfDuration(),
        ease: [0.23, 1, 0.32, 1],
        repeat: kfLoop() ? Infinity : 0,
      }
    );
    if (!kfLoop()) {
      Promise.resolve(kfControls.finished)
        .then(() => setKfPlaying(false))
        .catch(() => setKfPlaying(false));
    }
  };

  const kfCode = createMemo(() => {
    const kf = JSON.stringify(getKeyframesForPreset(kfPreset()));
    return `animate(
  element,
  ${kf},
  {
    duration: ${kfDuration()},
    ease: [0.23, 1, 0.32, 1],
    repeat: ${kfLoop() ? "Infinity" : "0"},
  }
);`;
  });

  // 6. Gesture & Hover Physics state
  const [hoverScale, setHoverScale] = createSignal(1.06);
  const [pressScale, setPressScale] = createSignal(0.93);
  const [hoverLift, setHoverLift] = createSignal(4);
  const [gestureState, setGestureState] = createSignal<"Idle" | "Hovered" | "Pressed">("Idle");
  let gestureCardRef: HTMLDivElement | undefined;

  const applyGesture = (state: "Idle" | "Hovered" | "Pressed") => {
    setGestureState(state);
    if (!gestureCardRef) return;
    const scale = state === "Pressed" ? pressScale() : state === "Hovered" ? hoverScale() : 1;
    const y = state === "Pressed" ? 1 : state === "Hovered" ? -hoverLift() : 0;
    animate(
      gestureCardRef,
      { scale, y },
      { type: "spring", stiffness: 420, damping: 24 }
    );
  };

  const gestureCode = createMemo(
    () => `// On pointer hover:
animate(card, { scale: ${hoverScale()}, y: -${hoverLift()} }, { type: "spring", stiffness: 420, damping: 24 });

// On pointer press:
animate(card, { scale: ${pressScale()}, y: 1 }, { type: "spring", stiffness: 420, damping: 24 });`
  );

  // 7. Shared Pill Indicator Glide state
  const PILL_TABS = ["Overview", "Tokens", "Physics", "Vitals"] as const;
  const [activePill, setActivePill] = createSignal<number>(0);
  const [glideDuration, setGlideDuration] = createSignal(0.24);
  let pillIndicatorRef: HTMLDivElement | undefined;
  const pillBtnRefs: HTMLButtonElement[] = [];

  const selectPillTab = (index: number) => {
    setActivePill(index);
    const btn = pillBtnRefs[index];
    if (!btn || !pillIndicatorRef) return;
    animate(
      pillIndicatorRef,
      { x: btn.offsetLeft, width: btn.offsetWidth },
      { duration: glideDuration(), ease: [0.23, 1, 0.32, 1] }
    );
  };

  onSettled(() => {
    const btn = pillBtnRefs[0];
    if (btn && pillIndicatorRef) {
      pillIndicatorRef.style.width = `${btn.offsetWidth}px`;
      pillIndicatorRef.style.transform = `translateX(${btn.offsetLeft}px)`;
    }
    return () => {
      stopKeyframe();
    };
  });

  const glideCode = createMemo(
    () => `animate(
  indicatorEl,
  { x: targetBtn.offsetLeft, width: targetBtn.offsetWidth },
  { duration: ${glideDuration()}, ease: [0.23, 1, 0.32, 1] }
);`
  );

  const replayStagger = () => {
    staggerRefs.forEach((el, idx) => {
      if (!el) return;
      animate(
        el,
        { opacity: [0, 1], y: [14, 0], scale: [0.92, 1] },
        {
          duration: staggerDuration(),
          delay: idx * staggerStep(),
          ease: [0.23, 1, 0.32, 1],
        }
      );
    });
  };

  const staggerCode = createMemo(
    () => `items.forEach((el, index) => {
  animate(
    el,
    { opacity: [0, 1], y: [14, 0], scale: [0.92, 1] },
    {
      duration: ${staggerDuration()},
      delay: index * ${staggerStep()},
      ease: [0.23, 1, 0.32, 1],
    }
  );
});`
  );

  // 8. 3D Tilt & Flip Card
  const [flipped, setFlipped] = createSignal(false);
  let tiltCardRef: HTMLDivElement | undefined;
  const handleTiltMove = (e: PointerEvent) => {
    if (!tiltCardRef || flipped()) return;
    const rect = tiltCardRef.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    animate(
      tiltCardRef,
      { rotateX: -py * 18, rotateY: px * 18 },
      { duration: 0.12, ease: [0.23, 1, 0.32, 1] }
    );
  };
  const resetTilt = () => {
    if (!tiltCardRef || flipped()) return;
    animate(
      tiltCardRef,
      { rotateX: 0, rotateY: 0 },
      { type: "spring", stiffness: 280, damping: 20 }
    );
  };
  const toggleFlip = () => {
    const next = !flipped();
    setFlipped(next);
    if (!tiltCardRef) return;
    animate(
      tiltCardRef,
      { rotateX: 0, rotateY: next ? 180 : 0 },
      { type: "spring", stiffness: 240, damping: 22 }
    );
  };

  // 9. SVG Path Draw & Sonar Pulse
  const [drawDuration, setDrawDuration] = createSignal(1.1);
  let svgPathRef: SVGPathElement | undefined;
  let sonarRingRef: HTMLDivElement | undefined;
  const replaySvgDraw = () => {
    if (svgPathRef) {
      animate(
        svgPathRef,
        { strokeDashoffset: [240, 0] },
        { duration: drawDuration(), ease: [0.23, 1, 0.32, 1] }
      );
    }
    if (sonarRingRef) {
      animate(
        sonarRingRef,
        { scale: [0.8, 2], opacity: [0.75, 0] },
        { duration: 1.1, ease: [0.23, 1, 0.32, 1] }
      );
    }
  };
  onSettled(() => {
    replaySvgDraw();
  });

  // 10. Scroll-Linked Progress
  const [scrollPct, setScrollPct] = createSignal(0);
  let scrollBarRef: HTMLDivElement | undefined;
  const handleScrollBox = (e: Event) => {
    const el = e.currentTarget as HTMLDivElement;
    const max = el.scrollHeight - el.clientHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
    setScrollPct(Math.round(ratio * 100));
    if (scrollBarRef) {
      animate(scrollBarRef, { scaleX: ratio }, { duration: 0.06 });
    }
  };

  // 11. Magnetic Button Pull
  let magnetRef: HTMLButtonElement | undefined;
  const handleMagnetMove = (e: PointerEvent) => {
    if (!magnetRef) return;
    const rect = magnetRef.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.35;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.35;
    animate(magnetRef, { x: dx, y: dy }, { duration: 0.12, ease: [0.23, 1, 0.32, 1] });
  };
  const resetMagnet = () => {
    if (!magnetRef) return;
    animate(magnetRef, { x: 0, y: 0 }, { type: "spring", stiffness: 320, damping: 18 });
  };

  // 12. Animated Number Counter
  const [counterVal, setCounterVal] = createSignal(1250);
  const [targetVal, setTargetVal] = createSignal(1250);
  let counterAnim: ReturnType<typeof animate> | undefined;
  let counterBarRef: HTMLDivElement | undefined;
  const animateCounterTo = (next: number) => {
    const from = counterVal();
    setTargetVal(next);
    counterAnim?.stop();
    counterAnim = animate(from, next, {
      duration: 0.65,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => setCounterVal(Math.round(latest)),
    });
    if (counterBarRef) {
      animate(
        counterBarRef,
        { scaleX: Math.min(1, next / 9999) },
        { duration: 0.65, ease: [0.23, 1, 0.32, 1] }
      );
    }
  };

  // 13. Attention Shake & Success Pop
  let feedbackBoxRef: HTMLDivElement | undefined;
  const [feedbackState, setFeedbackState] = createSignal<"idle" | "error" | "success">("idle");
  const triggerErrorShake = () => {
    setFeedbackState("error");
    if (!feedbackBoxRef) return;
    animate(
      feedbackBoxRef,
      { x: [0, -8, 8, -6, 6, -3, 3, 0] },
      { duration: 0.42, ease: "easeInOut" }
    );
  };
  const triggerSuccessPop = () => {
    setFeedbackState("success");
    if (!feedbackBoxRef) return;
    animate(
      feedbackBoxRef,
      { scale: [1, 1.07, 0.97, 1] },
      { type: "spring", duration: 0.38, bounce: 0.3 }
    );
  };

  // 14. Typewriter Text Reveal
  const TYPEWRITER_FULL = "Fine-grained Solid 2.0 signals + Motion spring physics at 120fps.";
  const [typedLen, setTypedLen] = createSignal(TYPEWRITER_FULL.length);
  let typewriterAnim: ReturnType<typeof animate> | undefined;
  const replayTypewriter = () => {
    typewriterAnim?.stop();
    setTypedLen(0);
    typewriterAnim = animate(0, TYPEWRITER_FULL.length, {
      duration: 1.4,
      ease: "linear",
      onUpdate: (latest) => setTypedLen(Math.floor(latest)),
    });
  };

  // 15. Height Expand & Collapse
  const [panelOpen, setPanelOpen] = createSignal(true);
  let expandPanelRef: HTMLDivElement | undefined;
  let expandChevronRef: SVGSVGElement | undefined;
  let expandAnim: ReturnType<typeof animate> | undefined;
  const toggleExpandPanel = () => {
    const next = !panelOpen();
    setPanelOpen(next);
    if (expandChevronRef) {
      animate(
        expandChevronRef,
        { rotate: next ? 180 : 0 },
        { type: "spring", duration: 0.28, bounce: 0.2 }
      );
    }
    if (!expandPanelRef) return;
    expandAnim?.stop();
    if (next) {
      const targetH = expandPanelRef.scrollHeight || 88;
      expandAnim = animate(
        expandPanelRef,
        { height: ["0px", `${targetH}px`], opacity: [0, 1] },
        { duration: 0.24, ease: [0.23, 1, 0.32, 1] }
      );
    } else {
      const curH = expandPanelRef.getBoundingClientRect().height || expandPanelRef.scrollHeight;
      expandPanelRef.style.height = `${curH}px`;
      expandAnim = animate(
        expandPanelRef,
        { height: "0px", opacity: 0 },
        { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
      );
    }
  };

  // 16. View Transition API (Shared-Element Morph)
  const VT_ITEMS = [
    { id: "signals", title: "Fine-Grained Signals", tag: "Core", metric: "0.4ms", summary: "Direct DOM bindings without virtual DOM diffing overhead." },
    { id: "wasm", title: "Wasm Edge Kernels", tag: "Compute", metric: "120fps", summary: "Run Rust/C++ WebAssembly workloads with reactive bindings." },
    { id: "ssg", title: "Static Markdown SSG", tag: "Content", metric: "97 routes", summary: "Prerendered HTML pages with instant client hydration." },
  ] as const;
  const [selectedVtId, setSelectedVtId] = createSignal<string | null>(null);
  const supportsViewTransition = () => typeof document !== "undefined" && "startViewTransition" in document;

  const toggleVtCard = (id: string | null) => {
    const update = () => {
      setSelectedVtId(id);
      flush();
    };
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    if (typeof doc.startViewTransition === "function") {
      doc.startViewTransition(update);
    } else {
      update();
    }
  };

  // 17. Page Transition (View Transition API vs Motion Slide)
  const DEMO_PAGES = [
    { id: "overview", title: "Overview", badge: "Route /", body: "Welcome to the solidUI workspace. Switch tabs above to preview native View Transitions or Motion directional slides." },
    { id: "analytics", title: "Analytics", badge: "Route /graphs", body: "Live SVG telemetry, radial gauges, and 60fps interaction metrics rendered with zero external chart dependencies." },
    { id: "settings", title: "Settings", badge: "Route /mcp", body: "Configure theme presets, MCP server transports, and reduced-motion preferences across your app." },
  ] as const;
  const [activePageIdx, setActivePageIdx] = createSignal(0);
  const [pageMode, setPageMode] = createSignal<"view-transition" | "motion">("view-transition");
  let pageStageRef: HTMLDivElement | undefined;

  const switchDemoPage = (nextIdx: number) => {
    if (nextIdx === activePageIdx()) return;
    const dir = nextIdx > activePageIdx() ? 1 : -1;

    if (pageMode() === "view-transition") {
      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };
      const update = () => {
        setActivePageIdx(nextIdx);
        flush();
      };
      if (typeof doc.startViewTransition === "function") {
        doc.startViewTransition(update);
      } else {
        update();
      }
      return;
    }

    setActivePageIdx(nextIdx);
    flush();
    if (pageStageRef) {
      animate(
        pageStageRef,
        { opacity: [0, 1], x: [dir * 20, 0] },
        { duration: 0.24, ease: [0.23, 1, 0.32, 1] }
      );
    }
  };

  return (
    <>
      <Title>Motion Playground — solidUI</Title>
      <div ref={motionEnter()} class="mx-auto w-full max-w-[1160px] px-4 py-7 sm:px-6 lg:px-8">
        <header class="mb-8 border-b border-border-subtle pb-6">
          <div class="mb-2 flex items-center gap-2">
            <span class="rounded-full border border-warning-subtle-border bg-warning-subtle-bg px-2.5 py-0.5 text-[11px] font-medium text-warning-subtle-text">
              Motion Lab
            </span>
            <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[11px] text-info-subtle-text">
              motion + solidUI
            </span>
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Motion &amp; Spring Playground
          </h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
            Tune spring physics (stiffness, damping, mass), cubic-bezier curves, transition delays, and staggered sequences with side-by-side live previews and copyable code.
          </p>
        </header>

        <div class="space-y-8">
          {/* 1. Spring Physics Section */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 text-[10px] font-medium text-primary-600 dark:text-primary-300">
                    Physics
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">1. Spring Animations</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Adjust stiffness, damping, mass, and delay — click the box or Replay to test feel.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <For each={SPRING_PRESETS}>
                  {(preset) => (
                    <button
                      type="button"
                      onClick={() => {
                        setStiffness(preset.stiffness);
                        setDamping(preset.damping);
                        setMass(preset.mass);
                        triggerSpring();
                      }}
                      class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-text-primary cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  )}
                </For>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={() => triggerSpring()}
                  class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                >
                  Replay
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              {/* Left: Controls + Code */}
              <div class="flex flex-col gap-4">
                <div class="grid gap-3 rounded-lg border border-border-subtle bg-bg-surface-2 p-4 sm:grid-cols-2">
                  <SliderControl label="Stiffness" value={stiffness()} min={50} max={600} step={10} onChange={setStiffness} />
                  <SliderControl label="Damping" value={damping()} min={4} max={50} step={1} onChange={setDamping} />
                  <SliderControl label="Mass" value={mass()} min={0.2} max={3} step={0.1} onChange={setMass} />
                  <SliderControl label="Delay" value={springDelay()} min={0} max={1} step={0.05} unit="s" onChange={setSpringDelay} />
                </div>
                <CodeBlock code={springCode()} title="Spring Config" language="ts" showLineNumbers={false} />
              </div>

              {/* Right: Live Box Stage */}
              <div class="flex min-h-[220px] flex-col items-start justify-center rounded-lg border border-primary-subtle-border/60 bg-primary-subtle-bg/25 p-6">
                <div class="w-full rounded-lg border border-dashed border-primary-subtle-border bg-bg-base/80 p-3">
                  <div
                    ref={springBoxRef}
                    onClick={() => triggerSpring()}
                    class="flex h-16 w-16 items-center justify-center rounded-xl border border-primary-400/50 bg-primary-600 text-xs font-semibold text-white ring-4 ring-primary-subtle-bg cursor-pointer select-none"
                  >
                    Spring
                  </div>
                </div>
                <p class="mt-4 text-[11px] text-primary-600 dark:text-primary-300">
                  Click box to toggle position, rotation &amp; scale.
                </p>
              </div>
            </div>
          </section>

          {/* 2. Cubic-Bezier & Easing Section */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 text-[10px] font-medium text-info-subtle-text">
                    Easing
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">2. Cubic-Bezier &amp; Easing Curves</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Compare custom cubic-bezier timing and delay side-by-side against linear motion.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <For each={BEZIER_PRESETS}>
                  {(preset) => (
                    <button
                      type="button"
                      onClick={() => {
                        setX1(preset.coords[0]);
                        setY1(preset.coords[1]);
                        setX2(preset.coords[2]);
                        setY2(preset.coords[3]);
                        triggerBezier();
                      }}
                      class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 font-mono text-[11px] text-text-secondary hover:border-border-strong hover:text-text-primary cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  )}
                </For>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={() => triggerBezier()}
                  class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                >
                  Run Race
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <div class="flex flex-col gap-4">
                <div class="flex flex-col gap-4 rounded-lg border border-border-subtle bg-bg-surface-2 p-4 sm:flex-row sm:items-center">
                  <svg viewBox="0 0 100 100" class="h-24 w-24 shrink-0 rounded-md border border-info-subtle-border bg-bg-surface">
                    <line x1="12" y1="88" x2="88" y2="12" stroke="var(--color-warning-500)" stroke-opacity="0.45" stroke-dasharray="3 3" />
                    <path d={bezierSvgPath()} fill="none" stroke="var(--color-info-500)" stroke-width="2.5" stroke-linecap="round" />
                    <circle cx="12" cy="88" r="3" fill="var(--color-success-500)" />
                    <circle cx="88" cy="12" r="3" fill="var(--color-primary-500)" />
                  </svg>
                  <div class="grid flex-1 gap-2.5 sm:grid-cols-2">
                    <SliderControl label="x1" value={x1()} min={0} max={1} step={0.01} onChange={setX1} />
                    <SliderControl label="y1" value={y1()} min={-0.4} max={1.4} step={0.05} onChange={setY1} />
                    <SliderControl label="x2" value={x2()} min={0} max={1} step={0.01} onChange={setX2} />
                    <SliderControl label="y2" value={y2()} min={-0.4} max={1.4} step={0.05} onChange={setY2} />
                    <SliderControl label="Duration" value={duration()} min={0.1} max={1.5} step={0.05} unit="s" onChange={setDuration} />
                    <SliderControl label="Delay" value={bezierDelay()} min={0} max={1} step={0.05} unit="s" onChange={setBezierDelay} />
                  </div>
                </div>
                <CodeBlock code={bezierCode()} title="Easing Config" language="ts" showLineNumbers={false} />
              </div>

              <div class="flex min-h-[220px] flex-col justify-center gap-5 rounded-lg border border-info-subtle-border/60 bg-info-subtle-bg/20 p-6">
                <div>
                  <span class="mb-1.5 block font-mono text-[11px] text-info-subtle-text">
                    cubic-bezier({x1()}, {y1()}, {x2()}, {y2()})
                  </span>
                  <div
                    ref={bezierBoxRef}
                    onClick={() => triggerBezier()}
                    class="flex h-12 w-14 items-center justify-center rounded-lg border border-info-subtle-border bg-info-500 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Curve
                  </div>
                </div>
                <div>
                  <span class="mb-1.5 block font-mono text-[11px] text-warning-subtle-text">
                    linear (reference)
                  </span>
                  <div
                    ref={linearBoxRef}
                    class="flex h-12 w-14 items-center justify-center rounded-lg border border-warning-subtle-border bg-warning-subtle-bg text-[11px] font-medium text-warning-subtle-text"
                  >
                    Linear
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Stagger & Delay Sequence */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-pending-subtle-border bg-pending-subtle-bg px-2 py-0.5 text-[10px] font-medium text-pending-subtle-text">
                    Sequence
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">3. Staggered List &amp; Delay</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Test staggered entrance timing across multiple items.
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                onClick={replayStagger}
                class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
              >
                Replay Stagger
              </button>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <div class="flex flex-col gap-4">
                <div class="grid gap-3 rounded-lg border border-border-subtle bg-bg-surface-2 p-4 sm:grid-cols-2">
                  <SliderControl label="Stagger Step" value={staggerStep()} min={0} max={0.2} step={0.01} unit="s" onChange={setStaggerStep} />
                  <SliderControl label="Item Duration" value={staggerDuration()} min={0.12} max={0.8} step={0.02} unit="s" onChange={setStaggerDuration} />
                </div>
                <CodeBlock code={staggerCode()} title="Stagger Sequence" language="ts" showLineNumbers={false} />
              </div>

              <div class="flex flex-col justify-center gap-2 rounded-lg border border-pending-subtle-border/50 bg-pending-subtle-bg/15 p-5">
                <For
                  each={[
                    { label: "01 · Tokens resolved", tone: "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300" },
                    { label: "02 · Layout measured", tone: "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text" },
                    { label: "03 · Layers composited", tone: "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text" },
                    { label: "04 · Ready", tone: "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text" },
                  ]}
                  keyed={false}
                >
                  {(item, idx) => (
                    <div
                      ref={(el) => {
                        staggerRefs[idx] = el;
                      }}
                      class="flex items-center justify-between rounded-md border border-border bg-bg-surface px-3.5 py-2.5 text-xs text-text-primary"
                    >
                      <span>{item().label}</span>
                      <span class={["rounded-full border px-2 py-0.5 font-mono text-[10px] tabular-nums", item().tone]}>
                        +{(idx * staggerStep()).toFixed(2)}s
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </section>

          {/* 4. Built-in solidUI Directives */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-2 py-0.5 text-[10px] font-medium text-success-subtle-text">
                    Directives
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">4. solidUI Motion Directives</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Built-in <code class="font-mono text-text-primary">motionPress()</code> and <code class="font-mono text-text-primary">motionPop()</code> helpers from <code class="font-mono text-text-primary">src/utils/motion.ts</code>.
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                onClick={() => setPopKey((k) => k + 1)}
                class="rounded-md border border-border bg-bg-surface-2 px-3 py-1 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
              >
                Re-mount Pop ({popKey()})
              </button>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                code={`import { motionPress, motionPop } from "../utils/motion";

<button ref={motionPress()}>Press Me</button>
<span ref={motionPop()}>Pop Badge</span>`}
                title="Directives Usage"
                language="tsx"
                showLineNumbers={false}
              />
              <div class="flex flex-wrap items-center justify-center gap-4 rounded-lg border border-border-subtle bg-bg-base p-6">
                <button
                  type="button"
                  ref={motionPress()}
                  class="rounded-md border border-primary-700/40 bg-primary-600 px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  Hold / Tap (motionPress)
                </button>
                <For each={[popKey()]}>
                  {() => (
                    <span
                      ref={motionPop()}
                      class="rounded-md border border-success-subtle-border bg-success-subtle-bg px-3 py-1.5 text-xs font-medium text-success-subtle-text"
                    >
                      Popped Badge #{popKey()}
                    </span>
                  )}
                </For>
              </div>
            </div>
          </section>

          {/* 5. Keyframe & Loop Choreography */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-danger-subtle-border bg-danger-subtle-bg px-2 py-0.5 text-[10px] font-medium text-danger-subtle-text">
                    Keyframes
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">5. Keyframe &amp; Loop Choreography</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Test multi-step keyframe arrays for attention shakes, floating badges, status pulses, and infinite loops.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <For
                  each={[
                    { id: "shake" as const, label: "Attention Shake" },
                    { id: "float" as const, label: "Float" },
                    { id: "pulse" as const, label: "Pulse" },
                    { id: "spin" as const, label: "Spin" },
                  ]}
                >
                  {(p) => (
                    <button
                      type="button"
                      onClick={() => {
                        setKfPreset(p.id);
                        playKeyframe(p.id);
                      }}
                      class={[
                        "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                        kfPreset() === p.id
                          ? "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text"
                          : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                      ]}
                    >
                      {p.label}
                    </button>
                  )}
                </For>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={() => (kfPlaying() ? stopKeyframe() : playKeyframe())}
                  class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                >
                  {kfPlaying() ? "Stop" : "Play Keyframes"}
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <div class="flex flex-col gap-4">
                <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-surface-2 p-4">
                  <div class="min-w-[180px] flex-1">
                    <SliderControl label="Duration" value={kfDuration()} min={0.3} max={2.5} step={0.05} unit="s" onChange={setKfDuration} />
                  </div>
                  <label class="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={kfLoop()}
                      onChange={(e) => {
                        setKfLoop(e.currentTarget.checked);
                        if (kfPlaying()) playKeyframe();
                      }}
                      class="accent-primary-500"
                    />
                    <span>Infinite Loop</span>
                  </label>
                </div>
                <CodeBlock code={kfCode()} title="Keyframe Array" language="ts" showLineNumbers={false} />
              </div>

              <div class="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-danger-subtle-border/50 bg-danger-subtle-bg/15 p-6">
                <div
                  ref={kfBoxRef}
                  onClick={() => playKeyframe()}
                  class="flex h-16 w-36 items-center justify-center rounded-xl border border-danger-subtle-border bg-danger-subtle-bg text-xs font-semibold text-danger-subtle-text cursor-pointer select-none"
                >
                  {kfPreset().toUpperCase()}
                </div>
                <p class="mt-4 text-[11px] text-text-tertiary">
                  Click the badge or Play Keyframes to preview.
                </p>
              </div>
            </div>
          </section>

          {/* 6. Interactive Gesture & Hover Physics */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-secondary-subtle-border bg-secondary-subtle-bg px-2 py-0.5 text-[10px] font-medium text-secondary-500 dark:text-secondary-300">
                    Gestures
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">6. Gesture &amp; Hover Spring</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Tune hover lift, hover scale, and press-down compression on an interactive surface.
                </p>
              </div>
              <span
                class={[
                  "rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                  gestureState() === "Pressed"
                    ? "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text"
                    : gestureState() === "Hovered"
                      ? "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text"
                      : "border-border bg-bg-surface-2 text-text-tertiary",
                ]}
              >
                State: {gestureState()}
              </span>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <div class="flex flex-col gap-4">
                <div class="grid gap-3 rounded-lg border border-border-subtle bg-bg-surface-2 p-4 sm:grid-cols-3">
                  <SliderControl label="Hover Scale" value={hoverScale()} min={1} max={1.18} step={0.01} onChange={setHoverScale} />
                  <SliderControl label="Press Scale" value={pressScale()} min={0.85} max={0.98} step={0.01} onChange={setPressScale} />
                  <SliderControl label="Hover Lift" value={hoverLift()} min={0} max={12} step={1} unit="px" onChange={setHoverLift} />
                </div>
                <CodeBlock code={gestureCode()} title="Pointer Spring" language="ts" showLineNumbers={false} />
              </div>

              <div class="flex min-h-[200px] items-center justify-center rounded-lg border border-secondary-subtle-border/50 bg-secondary-subtle-bg/15 p-6">
                <div
                  ref={gestureCardRef}
                  onPointerEnter={() => applyGesture("Hovered")}
                  onPointerLeave={() => applyGesture("Idle")}
                  onPointerDown={() => applyGesture("Pressed")}
                  onPointerUp={() => applyGesture("Hovered")}
                  class="flex w-60 flex-col gap-1.5 rounded-xl border border-secondary-subtle-border bg-bg-surface p-4 cursor-pointer select-none"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-text-primary">Interactive Card</span>
                    <span class="h-2 w-2 rounded-full bg-secondary-500" />
                  </div>
                  <p class="text-[11px] text-text-secondary">
                    Hover and hold down to feel spring scale + lift response.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 7. Shared Indicator Glide */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 text-[10px] font-medium text-info-subtle-text">
                    Layout Glide
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">7. Shared Pill Indicator Glide</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Animate indicator position and width smoothly across segmented controls.
                </p>
              </div>
              <div class="w-44">
                <SliderControl label="Glide Duration" value={glideDuration()} min={0.12} max={0.6} step={0.02} unit="s" onChange={setGlideDuration} />
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock code={glideCode()} title="Indicator Glide" language="ts" showLineNumbers={false} />
              <div class="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-lg border border-info-subtle-border/50 bg-info-subtle-bg/15 p-6">
                <div class="relative inline-flex items-center rounded-lg border border-border bg-bg-surface p-1">
                  <div
                    ref={pillIndicatorRef}
                    class="pointer-events-none absolute top-1 bottom-1 left-0 rounded-md bg-primary-600"
                    aria-hidden="true"
                  />
                  <For each={PILL_TABS} keyed={false}>
                    {(tab, idx) => (
                      <button
                        type="button"
                        ref={(el) => {
                          pillBtnRefs[idx] = el;
                        }}
                        onClick={() => selectPillTab(idx)}
                        class={[
                          "relative z-10 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                          activePill() === idx
                            ? "text-white"
                            : "text-text-secondary hover:text-text-primary",
                        ]}
                      >
                        {tab()}
                      </button>
                    )}
                  </For>
                </div>
                <span class="font-mono text-[11px] text-text-tertiary">
                  Active tab: {PILL_TABS[activePill()]}
                </span>
              </div>
            </div>
          </section>

          {/* 8. 3D Perspective Tilt & Card Flip */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
                    3D Transform
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">8. 3D Perspective Tilt &amp; Flip</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Pointer-tracked rotateX/rotateY tilt with spring settle and 180° card flip.
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                onClick={toggleFlip}
                class="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
              >
                {flipped() ? "Flip to Front" : "Flip Card 180°"}
              </button>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="3D Tilt & Flip"
                language="ts"
                showLineNumbers={false}
                code={`animate(cardEl, { rotateX: -py * 18, rotateY: px * 18 }, { duration: 0.12 });\n// On pointer leave:\nanimate(cardEl, { rotateX: 0, rotateY: 0 }, { type: "spring", stiffness: 280, damping: 20 });`}
              />
              <div
                class="flex min-h-[180px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6"
                style={{ perspective: "650px" }}
              >
                <div
                  ref={tiltCardRef}
                  onPointerMove={handleTiltMove}
                  onPointerLeave={resetTilt}
                  style={{ "transform-style": "preserve-3d" }}
                  class="flex h-32 w-56 cursor-pointer flex-col items-center justify-center rounded-xl border border-primary-subtle-border bg-gradient-to-br from-primary-500/20 via-bg-surface to-bg-surface-2 p-4 text-center shadow-lg"
                >
                  <span class="font-mono text-xs font-semibold text-primary-500">
                    {flipped() ? "BACK FACE (180°)" : "HOVER TO TILT"}
                  </span>
                  <span class="mt-1 text-[11px] text-text-secondary">
                    {flipped() ? "Spring-rotated in 3D space" : "Move pointer across card"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 9. SVG Path Draw & Sonar Pulse */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-success-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-success-subtle-text">
                    SVG Stroke
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">9. SVG Path Draw &amp; Sonar Pulse</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Animate vector stroke-dashoffset drawing paired with concentric pulse rings.
                </p>
              </div>
              <div class="flex items-center gap-3">
                <div class="w-40">
                  <SliderControl label="Draw Duration" value={drawDuration()} min={0.3} max={2.4} step={0.1} unit="s" onChange={setDrawDuration} />
                </div>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={replaySvgDraw}
                  class="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                >
                  Replay Draw
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="SVG Path Draw"
                language="ts"
                showLineNumbers={false}
                code={`animate(pathEl, { strokeDashoffset: [240, 0] }, { duration: ${drawDuration()}, ease: [0.23, 1, 0.32, 1] });\nanimate(ringEl, { scale: [0.8, 2], opacity: [0.75, 0] }, { duration: 1.1 });`}
              />
              <div class="relative flex min-h-[160px] items-center justify-center gap-10 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <svg width="140" height="64" viewBox="0 0 140 64" fill="none" aria-hidden="true">
                  <path
                    ref={svgPathRef}
                    d="M8 46 C 28 10, 48 10, 68 38 S 108 56, 132 16"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-dasharray="240"
                    stroke-dashoffset="240"
                    class="text-primary-500"
                  />
                </svg>
                <div class="relative flex h-12 w-12 items-center justify-center">
                  <div
                    ref={sonarRingRef}
                    class="absolute inset-0 rounded-full border-2 border-success-500"
                    style={{ opacity: 0 }}
                  />
                  <div class="h-4 w-4 rounded-full bg-success-500" />
                </div>
              </div>
            </div>
          </section>

          {/* 10. Scroll-Linked Progress */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-info-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-info-subtle-text">
                    Scroll Progress
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">10. Scroll-Linked Progress Bar</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Scroll inside the container to drive a GPU-composited scaleX progress indicator.
                </p>
              </div>
              <span class="rounded-full border border-border bg-bg-surface-2 px-2.5 py-0.5 font-mono text-xs font-semibold text-text-primary">
                {scrollPct()}%
              </span>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Scroll Progress"
                language="ts"
                showLineNumbers={false}
                code={`const ratio = el.scrollTop / (el.scrollHeight - el.clientHeight);\nanimate(barEl, { scaleX: ratio }, { duration: 0.06 });`}
              />
              <div class="overflow-hidden rounded-lg border border-border-subtle bg-bg-surface-2/40">
                <div class="h-1.5 w-full bg-bg-surface">
                  <div
                    ref={scrollBarRef}
                    class="h-full w-full origin-left bg-primary-500"
                    style={{ transform: "scaleX(0)" }}
                  />
                </div>
                <div
                  onScroll={handleScrollBox}
                  class="h-40 space-y-2.5 overflow-y-auto p-4 text-xs text-text-secondary"
                >
                  <For each={[1, 2, 3, 4, 5, 6, 7, 8]}>
                    {(row) => (
                      <div class="rounded-md border border-border-subtle bg-bg-surface px-3 py-2">
                        Scrollable item #{row} — scroll down to watch the top bar animate via <code class="font-mono text-text-primary">scaleX</code>.
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>
          </section>

          {/* 11. Magnetic Button Pull */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
                    Pointer Magnet
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">11. Magnetic Button Pull</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Button tracks the pointer with damped offset and springs back on leave.
                </p>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Magnetic Pull"
                language="ts"
                showLineNumbers={false}
                code={`const dx = (e.clientX - centerX) * 0.35;\nconst dy = (e.clientY - centerY) * 0.35;\nanimate(btn, { x: dx, y: dy }, { duration: 0.12 });\n// On leave: animate(btn, { x: 0, y: 0 }, { type: "spring", stiffness: 320, damping: 18 });`}
              />
              <div class="flex min-h-[160px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <button
                  type="button"
                  ref={magnetRef}
                  onPointerMove={handleMagnetMove}
                  onPointerLeave={resetMagnet}
                  class="rounded-xl border border-primary-subtle-border bg-primary-600 px-6 py-3 text-xs font-semibold text-white shadow-lg cursor-pointer"
                >
                  Hover &amp; Move Around Me
                </button>
              </div>
            </div>
          </section>

          {/* 12. Animated Number Counter */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-info-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-info-subtle-text">
                    Value Tween
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">12. Animated Number Counter</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Smoothly interpolate numeric readouts and progress bars using Motion value tweens.
                </p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <For each={[0, 1250, 4800, 9999]}>
                  {(preset) => (
                    <button
                      type="button"
                      ref={motionPress()}
                      onClick={() => animateCounterTo(preset)}
                      class={[
                        "rounded-md border px-2.5 py-1 font-mono text-xs cursor-pointer",
                        targetVal() === preset
                          ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                          : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                      ]}
                    >
                      {preset.toLocaleString()}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Value Interpolation"
                language="ts"
                showLineNumbers={false}
                code={`animate(from, ${targetVal()}, {\n  duration: 0.65,\n  ease: [0.23, 1, 0.32, 1],\n  onUpdate: (v) => setCount(Math.round(v)),\n});`}
              />
              <div class="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <div class="font-mono text-3xl font-bold tabular-nums text-text-primary">
                  {counterVal().toLocaleString()}
                </div>
                <div class="h-2 w-full max-w-xs overflow-hidden rounded-full bg-bg-surface">
                  <div
                    ref={counterBarRef}
                    class="h-full w-full origin-left bg-primary-500"
                    style={{ transform: `scaleX(${1250 / 9999})` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 13. Attention Shake & Success Pop */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-warning-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-warning-subtle-text">
                    Feedback
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">13. Error Shake &amp; Success Pop</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Micro-feedback keyframes for validation errors and confirmation states.
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={triggerErrorShake}
                  class="rounded-md border border-danger-subtle-border bg-danger-subtle-bg px-3 py-1.5 text-xs font-medium text-danger-subtle-text cursor-pointer"
                >
                  Trigger Error Shake
                </button>
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={triggerSuccessPop}
                  class="rounded-md border border-success-subtle-border bg-success-subtle-bg px-3 py-1.5 text-xs font-medium text-success-subtle-text cursor-pointer"
                >
                  Trigger Success Pop
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Feedback Micro-Animations"
                language="ts"
                showLineNumbers={false}
                code={`// Error Shake\nanimate(el, { x: [0, -8, 8, -6, 6, -3, 3, 0] }, { duration: 0.42 });\n// Success Pop\nanimate(el, { scale: [1, 1.07, 0.97, 1] }, { type: "spring", duration: 0.38, bounce: 0.3 });`}
              />
              <div class="flex min-h-[160px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <div
                  ref={feedbackBoxRef}
                  class={[
                    "rounded-xl border px-5 py-3 text-xs font-medium transition-colors",
                    feedbackState() === "error"
                      ? "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text"
                      : feedbackState() === "success"
                        ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                        : "border-border bg-bg-surface text-text-secondary",
                  ]}
                >
                  {feedbackState() === "error"
                    ? "Validation failed — try again"
                    : feedbackState() === "success"
                      ? "Saved successfully!"
                      : "Click a feedback trigger above"}
                </div>
              </div>
            </div>
          </section>

          {/* 14. Typewriter Text Reveal */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-info-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-info-subtle-text">
                    Streaming Text
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">14. Typewriter Text Reveal</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Character-by-character text reveal driven by Motion value interpolation.
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                onClick={replayTypewriter}
                class="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
              >
                Replay Typewriter
              </button>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Typewriter Reveal"
                language="ts"
                showLineNumbers={false}
                code={`animate(0, text.length, {\n  duration: 1.4,\n  ease: "linear",\n  onUpdate: (v) => setTypedLen(Math.floor(v)),\n});`}
              />
              <div class="flex min-h-[160px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <p class="max-w-md font-mono text-sm leading-relaxed text-text-primary">
                  {TYPEWRITER_FULL.slice(0, typedLen())}
                  <span class="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-primary-500 align-middle" />
                </p>
              </div>
            </div>
          </section>

          {/* 15. Height Expand & Collapse */}
          <section class="rounded-xl border border-border bg-bg-surface p-5 sm:p-6">
            <div class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded bg-primary-subtle-bg px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
                    Disclosure
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">15. Height Expand &amp; Collapse</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Interruptible container height animation paired with spring chevron rotation.
                </p>
              </div>
              <button
                type="button"
                ref={motionPress()}
                onClick={toggleExpandPanel}
                class="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
              >
                {panelOpen() ? "Collapse Panel" : "Expand Panel"}
              </button>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Height Expand"
                language="ts"
                showLineNumbers={false}
                code={`animate(el, { height: ["0px", \`\${el.scrollHeight}px\`], opacity: [0, 1] }, { duration: 0.24 });\nanimate(chevronEl, { rotate: open ? 180 : 0 }, { type: "spring", duration: 0.28 });`}
              />
              <div class="flex min-h-[160px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-6">
                <div class="w-full max-w-sm overflow-hidden rounded-lg border border-border bg-bg-surface">
                  <button
                    type="button"
                    onClick={toggleExpandPanel}
                    class="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-text-primary hover:bg-bg-surface-2/60 cursor-pointer"
                  >
                    <span>Release Notes · v2.0</span>
                    <svg
                      ref={expandChevronRef}
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      style={{ transform: "rotate(180deg)" }}
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <div ref={expandPanelRef} class="overflow-hidden">
                    <div class="border-t border-border-subtle px-3.5 py-3 text-xs leading-relaxed text-text-secondary">
                      Includes fine-grained signals, WebAssembly hooks, AI Elements, and 99 SSG prerendered routes.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 16. View Transition API */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2 py-0.5 text-[10px] font-medium text-info-subtle-text">
                    Web API
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">16. View Transition API (Shared Element Morph)</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Uses native <code class="font-mono text-text-primary">document.startViewTransition()</code> + <code class="font-mono text-text-primary">view-transition-name</code> with Solid 2.0 <code class="font-mono text-text-primary">flush()</code>.
                </p>
              </div>
              <div class="flex items-center gap-2">
                <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2.5 py-0.5 font-mono text-[10px] text-text-tertiary">
                  {supportsViewTransition() ? "Native API Active" : "Graceful Fallback"}
                </span>
                <Show when={selectedVtId() !== null}>
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => toggleVtCard(null)}
                    class="rounded-md border border-border bg-bg-surface-2 px-3 py-1 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
                  >
                    Back to Grid
                  </button>
                </Show>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="View Transition API + Solid 2.0"
                language="tsx"
                showLineNumbers={false}
                code={`import { flush } from "solid-js";

function openDetail(id: string | null) {
  const update = () => {
    setSelectedId(id);
    flush(); // Commit DOM synchronously for snapshot
  };
  if ("startViewTransition" in document) {
    document.startViewTransition(update);
  } else {
    update();
  }
}

<div style={{ "view-transition-name": "vt-hero-card" }}>...</div>`}
              />

              <div class="flex min-h-[190px] items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2/40 p-5">
                <Show
                  when={selectedVtId()}
                  fallback={
                    <div class="grid w-full gap-2.5 sm:grid-cols-3">
                      <For each={VT_ITEMS}>
                        {(item) => (
                          <button
                            type="button"
                            onClick={() => toggleVtCard(item.id)}
                            style={{ "view-transition-name": `vt-card-${item.id}` }}
                            class="flex flex-col items-start gap-2 rounded-lg border border-border bg-bg-surface p-3 text-left hover:border-border-strong cursor-pointer"
                          >
                            <span
                              style={{ "view-transition-name": `vt-tag-${item.id}` }}
                              class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 text-[10px] font-medium text-primary-600 dark:text-primary-300"
                            >
                              {item.tag}
                            </span>
                            <span
                              style={{ "view-transition-name": `vt-title-${item.id}` }}
                              class="text-xs font-semibold text-text-primary"
                            >
                              {item.title}
                            </span>
                            <span class="font-mono text-[10px] text-text-tertiary">Click to morph →</span>
                          </button>
                        )}
                      </For>
                    </div>
                  }
                >
                  {(id) => {
                    const item = () => VT_ITEMS.find((x) => x.id === id()) ?? VT_ITEMS[0];
                    return (
                      <div
                        style={{ "view-transition-name": `vt-card-${item().id}` }}
                        class="w-full rounded-lg border border-border-strong bg-bg-surface p-4"
                      >
                        <div class="mb-2 flex items-center justify-between gap-2">
                          <span
                            style={{ "view-transition-name": `vt-tag-${item().id}` }}
                            class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 text-[10px] font-medium text-primary-600 dark:text-primary-300"
                          >
                            {item().tag}
                          </span>
                          <span class="font-mono text-xs font-semibold text-emerald-500">{item().metric}</span>
                        </div>
                        <h3
                          style={{ "view-transition-name": `vt-title-${item().id}` }}
                          class="text-sm font-semibold text-text-primary"
                        >
                          {item().title}
                        </h3>
                        <p class="mt-1 text-xs leading-relaxed text-text-secondary">{item().summary}</p>
                        <button
                          type="button"
                          onClick={() => toggleVtCard(null)}
                          class="mt-3 rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-primary hover:border-border-strong cursor-pointer"
                        >
                          ← Collapse
                        </button>
                      </div>
                    );
                  }}
                </Show>
              </div>
            </div>
          </section>

          {/* 17. Page Transition */}
          <section class="rounded-xl border border-border bg-bg-surface p-5">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <div class="mb-1 flex items-center gap-2">
                  <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-2 py-0.5 text-[10px] font-medium text-success-subtle-text">
                    Navigation
                  </span>
                  <h2 class="text-base font-semibold text-text-primary">17. Page Transition (View Transition &amp; Motion)</h2>
                </div>
                <p class="text-xs text-text-secondary">
                  Compare native <code class="font-mono text-text-primary">::view-transition-old/new(vt-page)</code> against directional Motion slide transitions.
                </p>
              </div>

              <div class="flex items-center gap-1 rounded-md border border-border bg-bg-surface-2 p-0.5">
                <button
                  type="button"
                  onClick={() => setPageMode("view-transition")}
                  class={[
                    "rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors",
                    pageMode() === "view-transition"
                      ? "bg-bg-surface text-text-primary shadow-sm"
                      : "text-text-tertiary hover:text-text-primary",
                  ]}
                >
                  View Transition API
                </button>
                <button
                  type="button"
                  onClick={() => setPageMode("motion")}
                  class={[
                    "rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors",
                    pageMode() === "motion"
                      ? "bg-bg-surface text-text-primary shadow-sm"
                      : "text-text-tertiary hover:text-text-primary",
                  ]}
                >
                  Motion Slide
                </button>
              </div>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <CodeBlock
                title="Page Transition Pattern"
                language="css"
                showLineNumbers={false}
                code={`/* App.css */
::view-transition-old(vt-page) {
  animation: 180ms cubic-bezier(0.23, 1, 0.32, 1) both vt-page-out;
}
::view-transition-new(vt-page) {
  animation: 220ms cubic-bezier(0.23, 1, 0.32, 1) both vt-page-in;
}

/* TSX */
<main style={{ "view-transition-name": "vt-page" }}>
  {props.children}
</main>`}
              />

              <div class="flex flex-col justify-between rounded-lg border border-border-subtle bg-bg-surface-2/40 p-5">
                <div class="mb-4 flex flex-wrap items-center gap-1.5 border-b border-border-subtle pb-3">
                  <For each={DEMO_PAGES}>
                    {(pg, i) => (
                      <button
                        type="button"
                        onClick={() => switchDemoPage(i())}
                        class={[
                          "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                          activePageIdx() === i()
                            ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                            : "border-border bg-bg-surface text-text-secondary hover:text-text-primary",
                        ]}
                      >
                        {pg.title}
                      </button>
                    )}
                  </For>
                </div>

                <div
                  ref={pageStageRef}
                  style={pageMode() === "view-transition" ? { "view-transition-name": "vt-page" } : undefined}
                  class="rounded-lg border border-border bg-bg-surface p-4"
                >
                  <div class="mb-1.5 flex items-center justify-between">
                    <span class="text-sm font-semibold text-text-primary">
                      {DEMO_PAGES[activePageIdx()].title}
                    </span>
                    <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-tertiary">
                      {DEMO_PAGES[activePageIdx()].badge}
                    </span>
                  </div>
                  <p class="text-xs leading-relaxed text-text-secondary">
                    {DEMO_PAGES[activePageIdx()].body}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default MotionPlayground;
