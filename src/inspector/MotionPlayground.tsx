import { animate } from "motion";
import { createMemo, createSignal, For, onSettled } from "solid-js";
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
        </div>
      </div>
    </>
  );
}

export default MotionPlayground;
