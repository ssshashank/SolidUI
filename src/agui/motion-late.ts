import type { animate as Animate, hover as Hover, press as Press } from "motion";
import { still } from "./first-drawing";

/**
 * Stands in for the "motion" package in the AGUI kit bundle (vite.agui-kit.config.ts). The real package is a third of what a small page
 * downloads and nothing on a page needs it to be seen, so it comes a moment after the page, or at once when the person points at, touches
 * or types in the page, or something animates. An animation that would have to wait for it too long goes straight to its end.
 */
type Motion = { animate: typeof Animate; hover: typeof Hover; press: typeof Press };
type Controls = { stop(): void; finished: Promise<unknown> };

/** How long after the page has loaded the package is fetched, and how long an animation waits for it (longer looks like a dead page). */
const AFTER_PAGE = 1000;
const PATIENCE = 100;

let motion: Motion | undefined;
let loading: Promise<Motion | undefined> | undefined;
const waiting = new Set<() => void>();
/** The package, or nothing when it could not be fetched (offline, a new version on the server): the next call tries again. */
const load = () =>
  (loading ??= import("./motion-real").then(
    (m) => {
      motion = m;
      for (const f of waiting) f();
      waiting.clear();
      return m;
    },
    () => {
      loading = undefined;
      listen();
      return undefined;
    },
  ));

const FIRST = ["pointerover", "pointerdown", "touchstart", "keydown"];
let listening = false;
const onFirst = () => {
  listening = false;
  for (const t of FIRST) document.removeEventListener(t, onFirst, true);
  void load();
};
function listen() {
  if (listening || motion || typeof document === "undefined") return;
  listening = true;
  for (const t of FIRST) document.addEventListener(t, onFirst, { capture: true, passive: true });
}
let planned = false;
function plan() {
  if (planned || typeof window === "undefined") return;
  planned = true;
  listen();
  const later = () => setTimeout(load, AFTER_PAGE);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}

/** Runs `attach` now if motion is here, else once it is; the answer undoes it either way. */
function whenLoaded(attach: (m: Motion) => () => void): () => void {
  if (motion) return attach(motion);
  let undo: (() => void) | undefined;
  const run = () => {
    if (motion) undo = attach(motion);
  };
  waiting.add(run);
  plan();
  return () => {
    waiting.delete(run);
    undo?.();
  };
}

export const press = ((el: Element, onStart: never) => whenLoaded((m) => m.press(el, onStart))) as unknown as typeof Press;
export const hover = ((el: Element, onStart: never) => whenLoaded((m) => m.hover(el, onStart))) as unknown as typeof Hover;

/** Puts one end of an animation on the element by itself: `opacity: [0, 1]` is opacity 0 (first) or 1 (last), `y: [8, 0]` a transform. */
function put(el: unknown, frames: Record<string, unknown>, end: "first" | "last") {
  if (!(el instanceof HTMLElement || el instanceof SVGElement)) return;
  const move: string[] = [];
  let moves = false;
  for (const [k, v] of Object.entries(frames)) {
    if (end === "first" && !Array.isArray(v)) continue;
    const x = (Array.isArray(v) ? v[end === "first" ? 0 : v.length - 1] : v) as string | number;
    const unit = (u: string) => (typeof x === "number" ? `${x}${u}` : x);
    if (k === "x" || k === "y") move.push(Number(x) === 0 ? "" : `translate${k.toUpperCase()}(${unit("px")})`);
    else if (k === "scale") move.push(Number(x) === 1 ? "" : `scale(${x})`);
    else if (k.startsWith("rotate")) move.push(Number(x) === 0 ? "" : `${k}(${unit("deg")})`);
    else {
      el.style.setProperty(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), k === "opacity" || typeof x === "string" ? String(x) : unit("px"));
      continue;
    }
    moves = true;
  }
  if (moves) el.style.transform = move.filter(Boolean).join(" ") || "none";
}

export const animate = ((...args: never[]) => {
  const start = (m: Motion) => (m.animate as unknown as (...a: never[]) => Controls)(...args);
  if (motion && !still()) return start(motion);
  const [el, frames, options] = args as unknown as [unknown, unknown, { duration?: number; onUpdate?: (v: unknown) => void } | undefined];
  const place = (end: "first" | "last") => {
    if (frames && typeof frames === "object") put(el, frames as Record<string, unknown>, end);
    else if (end === "last") options?.onUpdate?.(frames); // a number going from `el` to `frames`
  };
  if (options?.duration === 0 || still()) {
    // no movement to show (an open Accordion's arrow when the page opens, a page that is on the screen already): no reason to fetch
    // the package now
    place("last");
    plan();
    return { stop() {}, finished: Promise.resolve() };
  }
  place("first");
  let controls: Controls | undefined;
  let stopped = false;
  const late = new Promise<undefined>((r) => setTimeout(r, PATIENCE));
  return {
    stop() {
      stopped = true;
      controls?.stop();
    },
    finished: Promise.race([load(), late]).then((m) => {
      if (stopped) return;
      if (m) return (controls = start(m)).finished;
      place("last");
    }),
  };
}) as unknown as typeof Animate;

/** motion's own reading of "reduce motion", without the package. */
export const prefersReducedMotion: { current: boolean | null } = { current: null };
export function initPrefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  const read = () => { prefersReducedMotion.current = q.matches; };
  q.addEventListener("change", read);
  read();
}
