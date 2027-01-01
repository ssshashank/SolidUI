import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { firstHtml } from "../../../utils/firstHtml";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { LucideIcon } from "../../_icons/lucide";

export type HighlighterAlign = "left" | "center" | "right";
export type HighlighterColor = "blue" | "amber" | "emerald" | "rose" | "violet";
export type HighlighterFormat = "bold" | "italic" | "underline";

export interface HighlighterProps {
  /** Initial HTML content inside the editable/selectable surface. */
  initialHtml?: string;
  /** Keep the floating formatting toolbar visible even before selecting text. */
  alwaysShowToolbar?: boolean;
  /** Initial highlight color swatch. */
  initialColor?: HighlighterColor;
  /** Initial font label shown in the toolbar. */
  initialFont?: string;
  /** Initial font size shown in the toolbar. */
  initialSize?: string;
  /** Initial text alignment. */
  initialAlign?: HighlighterAlign;
  /** Called when clicking "Ask AI". */
  onAskAi?: (selectedText: string) => void;
  /** Called when content HTML changes. */
  onChange?: (html: string) => void;
  /** Optional extra class on the outer container. */
  class?: string;
}

const FONT_OPTIONS = [
  { label: "Inter · Regular", family: "Inter, system-ui, sans-serif", weight: "400" },
  { label: "Inter · Medium", family: "Inter, system-ui, sans-serif", weight: "500" },
  { label: "Inter · Semibold", family: "Inter, system-ui, sans-serif", weight: "600" },
  { label: "Serif · Regular", family: "Georgia, serif", weight: "400" },
  { label: "Mono · Regular", family: "ui-monospace, monospace", weight: "400" },
];

const SIZE_OPTIONS = ["12px", "14px", "16px", "18px", "20px"];

const HIGHLIGHT_PALETTE: Record<
  HighlighterColor,
  { swatch: string; markBg: string; markText: string }
> = {
  blue: {
    swatch: "from-sky-400 to-blue-500",
    markBg: "rgba(59, 130, 246, 0.18)",
    markText: "#2563eb",
  },
  amber: {
    swatch: "from-amber-300 to-amber-500",
    markBg: "rgba(245, 158, 11, 0.22)",
    markText: "#b45309",
  },
  emerald: {
    swatch: "from-emerald-400 to-emerald-600",
    markBg: "rgba(16, 185, 129, 0.18)",
    markText: "#047857",
  },
  rose: {
    swatch: "from-rose-400 to-pink-500",
    markBg: "rgba(244, 63, 94, 0.18)",
    markText: "#be123c",
  },
  violet: {
    swatch: "from-violet-400 to-purple-600",
    markBg: "rgba(139, 92, 246, 0.18)",
    markText: "#6d28d9",
  },
};

const COLOR_KEYS: HighlighterColor[] = ["blue", "amber", "emerald", "rose", "violet"];

function execCommandSafe(command: string, value?: string) {
  if (typeof document === "undefined" || typeof document.execCommand !== "function") return;
  try {
    document.execCommand(command, false, value);
  } catch {
    // Ignore in JSDOM
  }
}

export function Highlighter(props: HighlighterProps): JSX.Element {
  let surfaceRef: HTMLDivElement | undefined;

  const [fontLabel, setFontLabel] = createSignal(props.initialFont ?? "Inter · Regular");
  const [fontSize, setFontSize] = createSignal(props.initialSize ?? "14px");
  const [color, setColor] = createSignal<HighlighterColor>(props.initialColor ?? "blue");
  const [align, setAlign] = createSignal<HighlighterAlign>(props.initialAlign ?? "left");
  const [activeFormats, setActiveFormats] = createSignal<Set<HighlighterFormat>>(new Set());
  const [selectedText, setSelectedText] = createSignal("");
  const [hasSelection, setHasSelection] = createSignal(false);
  const [hoveredTip, setHoveredTip] = createSignal<string | null>(null);

  const [fontOpen, setFontOpen] = createSignal(false);
  const [sizeOpen, setSizeOpen] = createSignal(false);
  const [colorOpen, setColorOpen] = createSignal(false);

  const [fontTriggerEl, setFontTriggerEl] = createSignal<HTMLElement | undefined>();
  const [fontMenuEl, setFontMenuEl] = createSignal<HTMLElement | undefined>();
  const [sizeTriggerEl, setSizeTriggerEl] = createSignal<HTMLElement | undefined>();
  const [sizeMenuEl, setSizeMenuEl] = createSignal<HTMLElement | undefined>();
  const [colorTriggerEl, setColorTriggerEl] = createSignal<HTMLElement | undefined>();
  const [colorMenuEl, setColorMenuEl] = createSignal<HTMLElement | undefined>();

  createOutsideClick(fontOpen, fontTriggerEl, fontMenuEl, () => setFontOpen(false));
  createOutsideClick(sizeOpen, sizeTriggerEl, sizeMenuEl, () => setSizeOpen(false));
  createOutsideClick(colorOpen, colorTriggerEl, colorMenuEl, () => setColorOpen(false));

  onSettled(() => {
    if (surfaceRef && props.initialHtml) {
      surfaceRef.innerHTML = props.initialHtml;
    }
  });

  const activeFont = createMemo(
    () => FONT_OPTIONS.find((f) => f.label === fontLabel()) ?? FONT_OPTIONS[0]
  );

  const toolbarVisible = createMemo(() => Boolean(props.alwaysShowToolbar) || hasSelection());

  const syncSelection = () => {
    if (typeof window === "undefined" || !surfaceRef) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !surfaceRef.contains(sel.anchorNode)) {
      setHasSelection(false);
      setSelectedText("");
      return;
    }
    const text = sel.toString().trim();
    setSelectedText(text);
    setHasSelection(text.length > 0);
  };

  const applyHighlightToSelection = (nextColor: HighlighterColor) => {
    setColor(nextColor);
    setColorOpen(false);
    if (typeof window === "undefined" || !surfaceRef) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !surfaceRef.contains(sel.anchorNode)) {
      return;
    }

    const palette = HIGHLIGHT_PALETTE[nextColor];
    const range = sel.getRangeAt(0);
    const mark = document.createElement("mark");
    mark.style.backgroundColor = palette.markBg;
    mark.style.color = palette.markText;
    mark.style.borderRadius = "4px";
    mark.style.padding = "1px 4px";
    try {
      const extracted = range.extractContents();
      mark.appendChild(extracted);
      range.insertNode(mark);
      sel.removeAllRanges();
      props.onChange?.(surfaceRef.innerHTML);
    } catch {
      // Fallback for cross-boundary selections
      execCommandSafe("hiliteColor", palette.markBg);
      props.onChange?.(surfaceRef.innerHTML);
    }
  };

  const toggleFormat = (format: HighlighterFormat) => {
    const next = new Set(activeFormats());
    if (next.has(format)) next.delete(format);
    else next.add(format);
    setActiveFormats(next);
    execCommandSafe(format);
    if (surfaceRef) props.onChange?.(surfaceRef.innerHTML);
  };

  const isFormatActive = (f: HighlighterFormat) => activeFormats().has(f);

  return (
    <div class={_CN("w-full flex flex-col items-center gap-5", props.class)}>
      {/* Floating Pill Toolbar */}
      <Show when={toolbarVisible()}>
        <div
          role="toolbar"
          aria-label="Text highlighter toolbar"
          class="relative flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-bg-surface px-2 py-1.5 shadow-lg"
        >
          {/* Ask AI gradient button */}
          <button
            type="button"
            onClick={() => props.onAskAi?.(selectedText())}
            class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-pink-400 to-fuchsia-400 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          >
            <LucideIcon name="Sparkles" size={12} />
            <span>Ask AI</span>
          </button>

          {/* Font family dropdown */}
          <div class="relative">
            <button
              ref={(el) => setFontTriggerEl(el)}
              type="button"
              aria-label="Font family"
              aria-expanded={fontOpen() ? "true" : "false"}
              onClick={() => {
                setSizeOpen(false);
                setColorOpen(false);
                setFontOpen((o) => !o);
              }}
              class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <span>{fontLabel()}</span>
              <LucideIcon name="ChevronDown" size={12} class="text-text-tertiary" />
            </button>

            <Show when={fontOpen()}>
              <div
                ref={(el) => setFontMenuEl(el)}
                role="menu"
                aria-label="Font options"
                class="absolute left-0 top-9 z-40 w-44 rounded-xl border border-border bg-bg-surface-2 p-1 shadow-xl"
              >
                <For each={FONT_OPTIONS}>
                  {(opt) => (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setFontLabel(opt.label);
                        setFontOpen(false);
                      }}
                      class={[
                        "w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                        fontLabel() === opt.label
                          ? "bg-bg-surface font-semibold text-text-primary"
                          : "text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary",
                      ]}
                    >
                      {opt.label}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

          {/* Font size dropdown */}
          <div class="relative">
            <button
              ref={(el) => setSizeTriggerEl(el)}
              type="button"
              aria-label="Font size"
              aria-expanded={sizeOpen() ? "true" : "false"}
              onClick={() => {
                setFontOpen(false);
                setColorOpen(false);
                setSizeOpen((o) => !o);
              }}
              class="inline-flex items-center gap-1 rounded-lg bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-primary hover:bg-bg-surface-3 transition-colors cursor-pointer"
            >
              <span>{fontSize()}</span>
              <LucideIcon name="ChevronDown" size={12} class="text-text-tertiary" />
            </button>

            <Show when={sizeOpen()}>
              <div
                ref={(el) => setSizeMenuEl(el)}
                role="menu"
                aria-label="Font size options"
                class="absolute left-0 top-9 z-40 w-24 rounded-xl border border-border bg-bg-surface-2 p-1 shadow-xl"
              >
                <For each={SIZE_OPTIONS}>
                  {(sz) => (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setFontSize(sz);
                        setSizeOpen(false);
                      }}
                      class={[
                        "w-full rounded-lg px-2.5 py-1 text-left font-mono text-xs transition-colors cursor-pointer",
                        fontSize() === sz
                          ? "bg-bg-surface font-semibold text-text-primary"
                          : "text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary",
                      ]}
                    >
                      {sz}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

          {/* Highlight color swatch */}
          <div class="relative">
            <button
              ref={(el) => setColorTriggerEl(el)}
              type="button"
              aria-label="Highlight color"
              aria-expanded={colorOpen() ? "true" : "false"}
              onClick={() => {
                setFontOpen(false);
                setSizeOpen(false);
                setColorOpen((o) => !o);
              }}
              class={[
                "h-6 w-6 rounded-full bg-gradient-to-b shadow-xs ring-2 ring-bg-surface transition-transform hover:scale-105 cursor-pointer",
                HIGHLIGHT_PALETTE[color()].swatch,
              ]}
            />

            <Show when={colorOpen()}>
              <div
                ref={(el) => setColorMenuEl(el)}
                role="menu"
                aria-label="Highlight color options"
                class="absolute left-1/2 top-9 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-bg-surface-2 p-1.5 shadow-xl"
              >
                <For each={COLOR_KEYS}>
                  {(c) => (
                    <button
                      type="button"
                      role="menuitem"
                      aria-label={`Highlight ${c}`}
                      onClick={() => applyHighlightToSelection(c)}
                      class={[
                        "h-5 w-5 rounded-full bg-gradient-to-b transition-transform hover:scale-110 cursor-pointer",
                        HIGHLIGHT_PALETTE[c].swatch,
                        color() === c ? "ring-2 ring-text-primary ring-offset-1 ring-offset-bg-surface-2" : "",
                      ]}
                    />
                  )}
                </For>
              </div>
            </Show>
          </div>

          <span class="mx-0.5 h-4 w-px bg-border-subtle" aria-hidden="true" />

          {/* Bold, Italic, Underline with shortcut tooltip */}
          <div class="flex items-center gap-0.5">
            <For
              each={[
                { key: "bold" as const, label: "B", tip: "Bold: ⌘ + B", textClass: "font-bold" },
                { key: "italic" as const, label: "I", tip: "Italic: ⌘ + I", textClass: "italic font-serif" },
                { key: "underline" as const, label: "U", tip: "Underline: ⌘ + U", textClass: "underline" },
              ]}
            >
              {(item) => (
                <div class="relative">
                  <Show when={hoveredTip() === item.tip}>
                    <span
                      role="tooltip"
                      class="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-bg-surface px-2.5 py-1 text-[11px] font-medium text-text-primary shadow-md"
                    >
                      {item.tip}
                    </span>
                  </Show>
                  <button
                    type="button"
                    aria-label={item.tip}
                    aria-pressed={isFormatActive(item.key) ? "true" : "false"}
                    onMouseEnter={() => setHoveredTip(item.tip)}
                    onMouseLeave={() => setHoveredTip((curr) => (curr === item.tip ? null : curr))}
                    onClick={() => toggleFormat(item.key)}
                    class={[
                      "inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs transition-colors cursor-pointer",
                      isFormatActive(item.key)
                        ? "bg-bg-surface-2 text-text-primary shadow-xs border border-border-subtle"
                        : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary",
                      item.textClass,
                    ]}
                  >
                    {item.label}
                  </button>
                </div>
              )}
            </For>
          </div>

          <span class="mx-0.5 h-4 w-px bg-border-subtle" aria-hidden="true" />

          {/* Alignment segmented control */}
          <div class="flex items-center gap-0.5 rounded-lg bg-bg-surface-2/80 p-0.5">
            <For
              each={[
                { id: "left" as const, icon: "AlignLeft" as const, label: "Align left" },
                { id: "center" as const, icon: "AlignCenter" as const, label: "Align center" },
                { id: "right" as const, icon: "AlignRight" as const, label: "Align right" },
              ]}
            >
              {(opt) => (
                <button
                  type="button"
                  aria-label={opt.label}
                  aria-pressed={align() === opt.id ? "true" : "false"}
                  onClick={() => setAlign(opt.id)}
                  class={[
                    "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer",
                    align() === opt.id
                      ? "bg-bg-surface text-text-primary shadow-xs"
                      : "text-text-tertiary hover:text-text-primary",
                  ]}
                >
                  <LucideIcon name={opt.icon} size={13} />
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>

      {/* Editable / Selectable Paragraph */}
      <div
        ref={(el) => {
          surfaceRef = el;
        }}
        role="textbox"
        aria-multiline="true"
        aria-label="Highlightable text content"
        contentEditable
        {...((firstHtml() ? { innerHTML: props.initialHtml } : {}) as object)}
        onMouseUp={syncSelection}
        onKeyUp={syncSelection}
        onInput={() => surfaceRef && props.onChange?.(surfaceRef.innerHTML)}
        style={{
          "font-family": activeFont().family,
          "font-weight": activeFont().weight,
          "font-size": fontSize(),
          outline: "none",
        }}
        class={[
          "w-full max-w-2xl rounded-xl px-4 py-2 leading-relaxed text-text-primary focus:outline-none",
          {
            "text-left": align() === "left",
            "text-center": align() === "center",
            "text-right": align() === "right",
          },
        ]}
      />
    </div>
  );
}

export default Highlighter;
