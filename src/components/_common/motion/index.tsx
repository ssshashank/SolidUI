import { animate } from "motion";
import { createEffect, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";

export interface MotionTiltCardProps {
  children: JSX.Element;
  maxTilt?: number;
  style?: string;
}

/**
 * Interactive 3D perspective tilt card powered by Motion spring physics.
 */
export function MotionTiltCard(props: MotionTiltCardProps) {
  let cardRef: HTMLDivElement | undefined;
  const maxTilt = () => props.maxTilt ?? 16;

  const onMove = (e: PointerEvent) => {
    if (!cardRef) return;
    const rect = cardRef.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    animate(
      cardRef,
      { rotateX: -py * maxTilt(), rotateY: px * maxTilt() },
      { duration: 0.12, ease: [0.23, 1, 0.32, 1] }
    );
  };

  const onLeave = () => {
    if (!cardRef) return;
    animate(
      cardRef,
      { rotateX: 0, rotateY: 0 },
      { type: "spring", stiffness: 280, damping: 20 }
    );
  };

  return (
    <div style={{ perspective: "650px" }}>
      <div
        ref={cardRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ "transform-style": "preserve-3d" }}
        class={_CN(
          "rounded-xl border border-border bg-bg-surface p-5 shadow-lg transition-colors hover:border-border-strong",
          props.style
        )}
      >
        {props.children}
      </div>
    </div>
  );
}

export interface MotionCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  style?: string;
}

/**
 * Smoothly interpolated numeric counter using Motion value tweens.
 */
export function MotionCounter(props: MotionCounterProps) {
  const [display, setDisplay] = createSignal(() => props.value);
  let activeAnim: ReturnType<typeof animate> | undefined;

  createEffect(
    () => props.value,
    (next) => {
      const from = display();
      if (from === next) return;
      activeAnim?.stop();
      activeAnim = animate(from, next, {
        duration: props.duration ?? 0.65,
        ease: [0.23, 1, 0.32, 1],
        onUpdate: (latest) => setDisplay(Math.round(latest)),
      });
      return () => activeAnim?.stop();
    }
  );

  return (
    <span class={_CN("font-mono tabular-nums", props.style)}>
      {props.prefix ?? ""}
      {display().toLocaleString()}
      {props.suffix ?? ""}
    </span>
  );
}

export interface MotionMagneticProps {
  children: JSX.Element;
  strength?: number;
  style?: string;
}

/**
 * Magnetic pointer-pull wrapper that smoothly tracks the cursor and springs back on leave.
 */
export function MotionMagnetic(props: MotionMagneticProps) {
  let elRef: HTMLDivElement | undefined;
  const strength = () => props.strength ?? 0.35;

  const onMove = (e: PointerEvent) => {
    if (!elRef) return;
    const rect = elRef.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength();
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength();
    animate(elRef, { x: dx, y: dy }, { duration: 0.12, ease: [0.23, 1, 0.32, 1] });
  };

  const onLeave = () => {
    if (!elRef) return;
    animate(elRef, { x: 0, y: 0 }, { type: "spring", stiffness: 320, damping: 18 });
  };

  return (
    <div
      ref={elRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      class={_CN("inline-block", props.style)}
    >
      {props.children}
    </div>
  );
}
