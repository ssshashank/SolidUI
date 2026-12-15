import { createEffect, createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

export type StickyNoteColor = "amber" | "sky" | "emerald" | "rose" | "violet";

export interface StickyNoteItem {
  id: string;
  /** Horizontal coordinate as percentage (0..100). */
  x: number;
  /** Vertical coordinate as percentage (0..100). */
  y: number;
  title?: string;
  content: string;
  author?: string;
  createdAt?: string;
  color?: StickyNoteColor;
  resolved?: boolean;
}

export interface StickyNotesProps {
  /** Underlying UI surface to annotate with sticky notes. */
  children?: JSX.Element;
  /** Controlled or initial notes list. */
  notes?: StickyNoteItem[];
  /** Enable clicking anywhere on the surface to drop a new note (defaults to true). */
  addOnClick?: boolean;
  /** Show the top control bar (defaults to true). */
  showToolbar?: boolean;
  /** Default author name stamped on newly created notes. */
  defaultAuthor?: string;
  /** Called when a note is added. */
  onAddNote?: (note: StickyNoteItem) => void;
  /** Called when a note is deleted. */
  onDeleteNote?: (id: string) => void;
  /** Called when a note is resolved/reopened. */
  onToggleResolve?: (id: string) => void;
  /** Called whenever the notes list changes. */
  onChange?: (notes: StickyNoteItem[]) => void;
  /** Optional extra class on the outer wrapper. */
  class?: string;
}

const COLOR_STYLES: Record<
  StickyNoteColor,
  { pin: string; badge: string; cardBorder: string; dot: string }
> = {
  amber: {
    pin: "bg-amber-400 text-amber-950 ring-amber-400/30",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    cardBorder: "border-amber-500/30",
    dot: "bg-amber-400",
  },
  sky: {
    pin: "bg-sky-500 text-white ring-sky-500/30",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    cardBorder: "border-sky-500/30",
    dot: "bg-sky-500",
  },
  emerald: {
    pin: "bg-emerald-500 text-white ring-emerald-500/30",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    cardBorder: "border-emerald-500/30",
    dot: "bg-emerald-500",
  },
  rose: {
    pin: "bg-rose-500 text-white ring-rose-500/30",
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    cardBorder: "border-rose-500/30",
    dot: "bg-rose-500",
  },
  violet: {
    pin: "bg-violet-500 text-white ring-violet-500/30",
    badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    cardBorder: "border-violet-500/30",
    dot: "bg-violet-500",
  },
};

const COLOR_OPTIONS: StickyNoteColor[] = ["amber", "sky", "emerald", "rose", "violet"];

export function StickyNotes(props: StickyNotesProps): JSX.Element {
  let surfaceRef: HTMLDivElement | undefined;
  let titleInputRef: HTMLInputElement | undefined;

  const [internalNotes, setInternalNotes] = createSignal<StickyNoteItem[]>([]);
  const [addMode, setAddMode] = createSignal(true);
  const [visible, setVisible] = createSignal(true);
  const [hoveredId, setHoveredId] = createSignal<string | null>(null);
  const [draftPoint, setDraftPoint] = createSignal<{ x: number; y: number } | null>(null);
  const [draftTitle, setDraftTitle] = createSignal("");
  const [draftContent, setDraftContent] = createSignal("");
  const [draftColor, setDraftColor] = createSignal<StickyNoteColor>("amber");

  createEffect(
    () => props.notes,
    (next) => {
      if (next !== undefined) {
        setInternalNotes(next);
      }
    }
  );

  createEffect(
    () => props.addOnClick,
    (val) => {
      if (val !== undefined) setAddMode(val);
    }
  );

  const notes = createMemo(() => props.notes ?? internalNotes());

  const updateNotes = (updater: (prev: StickyNoteItem[]) => StickyNoteItem[]) => {
    const next = updater(notes());
    if (props.notes === undefined) {
      setInternalNotes(next);
    }
    props.onChange?.(next);
  };

  const handleSurfaceClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (e) => {
    if (!addMode() || !visible() || !surfaceRef) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-sticky-pin], [data-sticky-composer], [data-sticky-toolbar]")) {
      return;
    }

    const rect = surfaceRef.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    const x = Math.min(94, Math.max(6, ((e.clientX - rect.left) / w) * 100));
    const y = Math.min(92, Math.max(8, ((e.clientY - rect.top) / h) * 100));

    setDraftPoint({ x, y });
    setDraftTitle("");
    setDraftContent("");
    requestAnimationFrame(() => titleInputRef?.focus());
  };

  const handleSaveDraft = () => {
    const pt = draftPoint();
    const body = draftContent().trim();
    const heading = draftTitle().trim();
    if (!pt || (!body && !heading)) return;

    const created: StickyNoteItem = {
      id: `note-${createUniqueId()}`,
      x: Number(pt.x.toFixed(2)),
      y: Number(pt.y.toFixed(2)),
      title: heading || "Note",
      content: body || heading,
      author: props.defaultAuthor ?? "You",
      createdAt: "Just now",
      color: draftColor(),
      resolved: false,
    };

    updateNotes((prev) => [...prev, created]);
    props.onAddNote?.(created);
    setDraftPoint(null);
    setDraftTitle("");
    setDraftContent("");
  };

  const handleDelete = (id: string) => {
    updateNotes((prev) => prev.filter((n) => n.id !== id));
    props.onDeleteNote?.(id);
    if (hoveredId() === id) setHoveredId(null);
  };

  const handleToggleResolve = (id: string) => {
    updateNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, resolved: !n.resolved } : n))
    );
    props.onToggleResolve?.(id);
  };

  return (
    <div
      class={_CN(
        "w-full overflow-hidden rounded-2xl border border-border bg-bg-surface text-text-primary shadow-sm",
        props.class
      )}
    >
      {/* Optional Toolbar */}
      <Show when={props.showToolbar ?? true}>
        <div
          data-sticky-toolbar
          class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/60 px-3.5 py-2.5 text-xs"
        >
          <div class="flex items-center gap-2">
            <LucideIcon name="StickyNote" size={14} class="text-amber-500" />
            <span class="font-semibold text-text-primary">Sticky Notes</span>
            <span class="rounded-full border border-border bg-bg-surface px-2 py-0.5 font-mono text-[11px] text-text-secondary">
              {notes().length}
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={addMode() ? "true" : "false"}
              onClick={() => setAddMode((m) => !m)}
              class={[
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                addMode()
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-border bg-bg-surface text-text-secondary hover:text-text-primary",
              ]}
            >
              <LucideIcon name="MessageSquarePlus" size={12} />
              <span>{addMode() ? "Click anywhere to pin" : "Add Note"}</span>
            </button>

            <button
              type="button"
              aria-label={visible() ? "Hide notes" : "Show notes"}
              onClick={() => setVisible((v) => !v)}
              class="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-bg-surface text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <LucideIcon name={visible() ? "Eye" : "EyeOff"} size={13} />
            </button>
          </div>
        </div>
      </Show>

      {/* Interactive Surface */}
      <div
        ref={(el) => {
          surfaceRef = el;
        }}
        role="region"
        aria-label="Sticky notes canvas"
        onClick={handleSurfaceClick}
        class={[
          "relative min-h-[280px] w-full select-none",
          addMode() && visible() ? "cursor-crosshair" : "",
        ]}
      >
        {props.children}

        {/* Existing Sticky Note Pins */}
        <Show when={visible()}>
          <For each={notes()}>
            {(note, idx) => {
              const palette = () => COLOR_STYLES[note.color ?? "amber"];
              const isHovered = () => hoveredId() === note.id;
              const openLeft = () => note.x > 62;
              const openBelow = () => note.y < 38;

              return (
                <div
                  data-sticky-pin
                  style={{
                    left: `${note.x}%`,
                    top: `${note.y}%`,
                  }}
                  onMouseEnter={() => setHoveredId(note.id)}
                  onMouseLeave={() => setHoveredId((curr) => (curr === note.id ? null : curr))}
                  class="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                >
                  {/* Pin Marker */}
                  <button
                    type="button"
                    aria-label={`Sticky note ${idx() + 1}: ${note.title ?? note.content}`}
                    onFocus={() => setHoveredId(note.id)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHoveredId((curr) => (curr === note.id ? null : note.id));
                    }}
                    class={[
                      "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold shadow-md ring-4 transition-transform hover:scale-110 cursor-pointer",
                      palette().pin,
                      note.resolved ? "opacity-60" : "",
                    ]}
                  >
                    <Show when={!note.resolved} fallback={<LucideIcon name="Check" size={12} />}>
                      {idx() + 1}
                    </Show>
                  </button>

                  {/* Hover Detailed Note Card */}
                  <Show when={isHovered()}>
                    <div
                      role="dialog"
                      aria-label={note.title ?? "Note details"}
                      class={[
                        "absolute z-40 w-64 rounded-xl border bg-bg-surface p-3 text-left shadow-xl",
                        palette().cardBorder,
                        openLeft() ? "right-0" : "left-0",
                        openBelow() ? "top-9" : "bottom-9",
                      ]}
                    >
                      <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <span class={_CN("h-2 w-2 shrink-0 rounded-full", palette().dot)} />
                          <p class="truncate text-xs font-semibold text-text-primary">
                            {note.title ?? "Note"}
                          </p>
                        </div>

                        <div class="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={note.resolved ? "Reopen note" : "Resolve note"}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleResolve(note.id);
                            }}
                            class="inline-flex h-6 w-6 items-center justify-center rounded-md text-text-tertiary hover:bg-bg-surface-2 hover:text-emerald-500 transition-colors cursor-pointer"
                          >
                            <LucideIcon name="Check" size={12} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete note ${note.title ?? ""}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(note.id);
                            }}
                            class="inline-flex h-6 w-6 items-center justify-center rounded-md text-text-tertiary hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
                          >
                            <LucideIcon name="Trash2" size={12} />
                          </button>
                        </div>
                      </div>

                      <p
                        class={[
                          "mt-1.5 text-xs leading-relaxed text-text-secondary",
                          note.resolved ? "line-through opacity-70" : "",
                        ]}
                      >
                        {note.content}
                      </p>

                      <div class="mt-2.5 flex items-center justify-between border-t border-border-subtle pt-2 text-[10px] text-text-tertiary">
                        <span>{note.author ?? "Teammate"}</span>
                        <span>{note.createdAt ?? "Just now"}</span>
                      </div>
                    </div>
                  </Show>
                </div>
              );
            }}
          </For>
        </Show>

        {/* Inline Click-to-Add Note Composer */}
        <Show when={draftPoint()}>
          {(pt) => {
            const openLeft = () => pt().x > 60;
            const openBelow = () => pt().y < 55;

            return (
              <div
                data-sticky-composer
                style={{
                  left: `${pt().x}%`,
                  top: `${pt().y}%`,
                }}
                onClick={(e) => e.stopPropagation()}
                class="absolute z-50 -translate-x-1/2 -translate-y-1/2"
              >
                <span
                  class={[
                    "flex h-7 w-7 items-center justify-center rounded-full shadow-md ring-4 animate-pulse",
                    COLOR_STYLES[draftColor()].pin,
                  ]}
                >
                  <LucideIcon name="Plus" size={13} />
                </span>

                <div
                  class={[
                    "absolute z-50 w-64 rounded-xl border border-border bg-bg-surface p-3 shadow-2xl",
                    openLeft() ? "right-0" : "left-0",
                    openBelow() ? "top-9" : "bottom-9",
                  ]}
                >
                  <div class="mb-2 flex items-center justify-between">
                    <span class="text-[11px] font-semibold text-text-primary">New Sticky Note</span>
                    <button
                      type="button"
                      aria-label="Cancel note"
                      onClick={() => setDraftPoint(null)}
                      class="text-text-tertiary hover:text-text-primary cursor-pointer"
                    >
                      <LucideIcon name="X" size={13} />
                    </button>
                  </div>

                  <input
                    ref={(el) => {
                      titleInputRef = el;
                    }}
                    type="text"
                    value={draftTitle()}
                    onInput={(e) => setDraftTitle(e.currentTarget.value)}
                    placeholder="Title (optional)"
                    class="mb-1.5 w-full rounded-lg border border-border bg-bg-base/70 px-2.5 py-1 text-xs text-text-primary placeholder:text-text-tertiary focus:border-primary-500 focus:outline-none"
                  />

                  <textarea
                    rows={2}
                    value={draftContent()}
                    onInput={(e) => setDraftContent(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        handleSaveDraft();
                      } else if (e.key === "Escape") {
                        setDraftPoint(null);
                      }
                    }}
                    placeholder="Write feedback or note..."
                    class="w-full resize-none rounded-lg border border-border bg-bg-base/70 px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-tertiary focus:border-primary-500 focus:outline-none"
                  />

                  <div class="mt-2 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1">
                      <For each={COLOR_OPTIONS}>
                        {(color) => (
                          <button
                            type="button"
                            aria-label={`Color ${color}`}
                            onClick={() => setDraftColor(color)}
                            class={[
                              "h-4 w-4 rounded-full transition-transform cursor-pointer",
                              COLOR_STYLES[color].dot,
                              draftColor() === color
                                ? "scale-115 ring-2 ring-text-primary ring-offset-1 ring-offset-bg-surface"
                                : "opacity-70 hover:opacity-100",
                            ]}
                          />
                        )}
                      </For>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      class="rounded-lg bg-text-primary px-3 py-1 text-[11px] font-medium text-bg-base hover:opacity-90 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            );
          }}
        </Show>
      </div>
    </div>
  );
}

export default StickyNotes;
