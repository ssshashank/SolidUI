import { createEffect, createMemo, createSignal } from "solid-js";
import { _CN } from "../../../utils/cn";

/** Braille-family spinners (classic & grid-based dot patterns). */
export type UnicodeSpinnerBrailleName =
  | "braille"
  | "braillewave"
  | "dna"
  | "scan"
  | "rain"
  | "scanline"
  | "pulse"
  | "snake"
  | "sparkle"
  | "cascade"
  | "columns"
  | "orbit"
  | "breathe"
  | "waverows"
  | "checkerboard"
  | "helix"
  | "fillsweep"
  | "diagswipe"
  | "ring"
  | "bounce"
  | "heartbeat"
  | "equalizer"
  | "matrix"
  | "spiral"
  | "shimmer"
  | "typing";

/** Block & box-drawing element spinners. */
export type UnicodeSpinnerBlockName =
  | "cursor"
  | "blocks"
  | "blockwave"
  | "shade"
  | "quadsnake"
  | "corners"
  | "tracer";

/** Arrow & geometric glyph spinners. */
export type UnicodeSpinnerArrowName =
  | "chevrons"
  | "dash"
  | "compass"
  | "arc"
  | "halfmoon"
  | "diamond"
  | "line";

export type UnicodeSpinnerName = UnicodeSpinnerBrailleName | UnicodeSpinnerBlockName | UnicodeSpinnerArrowName;

export type UnicodeSpinnerColorMode = "solid" | "gradient" | "cycle";

interface SpinnerFrameSet {
  frames: string[];
  /** Milliseconds between frames. */
  interval: number;
}

export const UNICODE_SPINNER_CATEGORIES: { label: string; names: UnicodeSpinnerName[] }[] = [
  {
    label: "Braille",
    names: [
      "braille", "braillewave", "dna", "scan", "rain", "scanline", "pulse", "snake", "sparkle",
      "cascade", "columns", "orbit", "breathe", "waverows", "checkerboard", "helix", "fillsweep",
      "diagswipe", "ring", "bounce", "heartbeat", "equalizer", "matrix", "spiral", "shimmer", "typing",
    ],
  },
  {
    label: "Block & Box",
    names: ["cursor", "blocks", "blockwave", "shade", "quadsnake", "corners", "tracer"],
  },
  {
    label: "Arrows & Geometric",
    names: ["chevrons", "dash", "compass", "arc", "halfmoon", "diamond", "line"],
  },
];

/**
 * 40 curated Unicode frame sets spanning braille, block/box-drawing, and arrow/geometric
 * families — inspired by the "Unicode Spinners Pro" catalog of text-based loaders.
 */
export const UNICODE_SPINNER_FRAMES: Record<UnicodeSpinnerName, SpinnerFrameSet> = {
  // Braille
  braille: { frames: ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"], interval: 80 },
  braillewave: { frames: ["⠁", "⠉", "⠙", "⠚", "⠒", "⠂", "⠂", "⠒", "⠲", "⠴", "⠤", "⠄"], interval: 80 },
  dna: { frames: ["⣾", "⣽", "⣻", "⢿", "⡿", "⣟", "⣯", "⣷"], interval: 80 },
  scan: { frames: ["⠈", "⠐", "⠠", "⢀", "⡀", "⠄", "⠂", "⠁"], interval: 90 },
  rain: { frames: ["⠅", "⠃", "⠉", "⠘", "⠰", "⠤", "⠆", "⠇"], interval: 90 },
  scanline: { frames: ["▏", "▎", "▍", "▌", "▋", "▊", "▉", "█", "▉", "▊", "▋", "▌", "▍", "▎"], interval: 60 },
  pulse: { frames: ["◐", "◓", "◑", "◒"], interval: 120 },
  snake: { frames: ["▹▹▹▹▹", "▸▹▹▹▹", "▹▸▹▹▹", "▹▹▸▹▹", "▹▹▹▸▹", "▹▹▹▹▸"], interval: 120 },
  sparkle: { frames: ["✶", "✸", "✹", "✺", "✹", "✷"], interval: 90 },
  cascade: { frames: ["⠁", "⠃", "⠇", "⡇", "⣇", "⣧", "⣷", "⣿"], interval: 90 },
  columns: { frames: ["⡀", "⡄", "⡆", "⡇", "⣇", "⣧", "⣷", "⣿", "⢿", "⠿", "⠟", "⠏"], interval: 80 },
  orbit: { frames: ["◜", "◠", "◝", "◞", "◡", "◟"], interval: 100 },
  breathe: { frames: ["·", "•", "●", "•"], interval: 220 },
  waverows: { frames: ["⣀", "⣄", "⣤", "⣦", "⣶", "⣷", "⣿", "⣷", "⣶", "⣦", "⣤", "⣄"], interval: 80 },
  checkerboard: { frames: ["▚", "▞"], interval: 180 },
  helix: { frames: ["⢹", "⢺", "⢼", "⣸", "⣇", "⡧", "⡗", "⡏"], interval: 90 },
  fillsweep: { frames: ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"], interval: 70 },
  diagswipe: { frames: ["⬋", "⬊", "⬈", "⬉"], interval: 120 },
  ring: { frames: ["○", "◔", "◑", "◕", "●", "◕", "◑", "◔"], interval: 100 },
  bounce: { frames: ["⠁", "⠂", "⠄", "⡀", "⢀", "⠠", "⠐", "⠈"], interval: 100 },
  heartbeat: { frames: ["♡", "❤", "♡"], interval: 260 },
  equalizer: { frames: ["▂▅▇▃", "▃▂▅▇", "▇▃▂▅", "▅▇▃▂"], interval: 100 },
  matrix: { frames: ["0101", "1010", "0110", "1001"], interval: 150 },
  spiral: { frames: ["◴", "◷", "◶", "◵"], interval: 120 },
  shimmer: { frames: ["●"], interval: 1000 },
  typing: { frames: [".  ", ".. ", "...", "   "], interval: 350 },

  // Block & Box
  cursor: { frames: ["▌", " "], interval: 500 },
  blocks: { frames: ["▖", "▘", "▝", "▗"], interval: 120 },
  blockwave: { frames: ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█", "▇", "▆", "▅", "▄", "▃", "▂"], interval: 70 },
  shade: { frames: ["░", "▒", "▓", "█", "▓", "▒"], interval: 120 },
  quadsnake: { frames: ["▘", "▝", "▗", "▖"], interval: 140 },
  corners: { frames: ["┌", "┐", "┘", "└"], interval: 150 },
  tracer: { frames: ["[■   ]", "[ ■  ]", "[  ■ ]", "[   ■]", "[  ■ ]", "[ ■  ]"], interval: 90 },

  // Arrows & Geometric
  chevrons: { frames: ["◢", "◣", "◤", "◥"], interval: 120 },
  dash: { frames: ["-", "\\", "|", "/"], interval: 100 },
  compass: { frames: ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"], interval: 100 },
  arc: { frames: ["◜", "◝", "◞", "◟"], interval: 100 },
  halfmoon: { frames: ["◐", "◑"], interval: 180 },
  diamond: { frames: ["◇", "◈", "◆", "◈"], interval: 150 },
  line: { frames: ["╴", "─", "━", "─"], interval: 110 },
};

export interface UnicodeSpinnerProps {
  /** Which curated frame set to animate (default "braille"). */
  name?: UnicodeSpinnerName;
  /** Optional trailing label, e.g. "Thinking…". */
  label?: string;
  /** Sweep a shimmering highlight across the label text (for AI "thinking" states). */
  shimmerLabel?: boolean;
  /** Font size in px for the glyph + label (default 14). */
  size?: number;
  /** Solid glyph color. Ignored when `colorMode` is "gradient" or "cycle". */
  color?: string;
  /** Colors used for "gradient" (CSS linear-gradient text) or "cycle" (step through per frame) modes. */
  colors?: string[];
  colorMode?: UnicodeSpinnerColorMode;
  /** Override the frame set's default interval (ms). */
  intervalMs?: number;
  class?: string;
}

/**
 * Zero-dependency, monospace Unicode text spinner. Renders fixed-width glyph frames on an
 * interval so surrounding text never shifts, with `role="status"` / `aria-busy` built in.
 */
export function UnicodeSpinner(props: UnicodeSpinnerProps) {
  const [frameIndex, setFrameIndex] = createSignal(0);

  const frameSet = createMemo(() => UNICODE_SPINNER_FRAMES[props.name ?? "braille"]);
  const colorMode = () => props.colorMode ?? "solid";

  createEffect(
    () => [frameSet(), props.intervalMs] as const,
    ([set, intervalOverride]) => {
      setFrameIndex(0);
      if (set.frames.length <= 1) return;
      const id = setInterval(() => {
        setFrameIndex((i) => (i + 1) % set.frames.length);
      }, intervalOverride ?? set.interval);
      return () => clearInterval(id);
    }
  );

  const glyph = () => frameSet().frames[frameIndex() % frameSet().frames.length];

  // Fixed per spinner (not per-frame) so the glyph box never reflows as frames change length.
  const maxFrameChars = createMemo(() => Math.max(1, ...frameSet().frames.map((f) => f.length)));

  const glyphStyle = createMemo(() => {
    const mode = colorMode();
    const colors = props.colors ?? [];
    if (mode === "gradient" && colors.length >= 2) {
      return {
        "background-image": `linear-gradient(90deg, ${colors.join(", ")})`,
        "-webkit-background-clip": "text",
        "background-clip": "text",
        color: "transparent",
      };
    }
    if (mode === "cycle" && colors.length > 0) {
      return { color: colors[frameIndex() % colors.length] };
    }
    return { color: props.color ?? "currentColor" };
  });

  return (
    <span
      role="status"
      aria-busy="true"
      aria-label={props.label ?? "Loading"}
      class={_CN("inline-flex items-center gap-1.5 font-mono leading-none", props.class)}
      style={{ "font-size": `${props.size ?? 14}px`, "line-height": 1 }}
    >
      <span
        aria-hidden="true"
        class="inline-block h-[1.3em] shrink-0 overflow-hidden text-center align-middle whitespace-nowrap tabular-nums"
        style={{ ...glyphStyle(), width: `${Math.max(1.3, maxFrameChars() * 0.95)}em` }}
      >
        {glyph()}
      </span>
      {props.label ? (
        <span
          class={_CN(
            "text-text-secondary",
            props.shimmerLabel && "unicode-spinner-shimmer"
          )}
        >
          {props.label}
        </span>
      ) : null}
    </span>
  );
}

export default UnicodeSpinner;
