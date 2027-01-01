import { createEffect, createMemo, createSignal, For, onCleanup, Show, type ComponentProps } from "solid-js";
import { _CN } from "../../../utils/cn";
import { motionEnter } from "../../../utils/motion";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "../dropdown";
import { HorizontalSlider } from "../horizontalSlider";
import { Input } from "../inputField";
import { Modal } from "../modal";

export interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  wipLimit?: number;
  delta?: string;
  doneMetricLabel?: string;
}

export interface KanbanAssignee {
  name: string;
  initials: string;
  color?: string;
}

export interface KanbanCard {
  id: string;
  key: string;
  title: string;
  columnId: string;
  stream: string;
  completedDays: number;
  totalDays: number;
  targetDate: string;
  assignee: KanbanAssignee;
  prNumber?: string;
  onPathToLaunch?: boolean;
  blocked?: boolean;
  hasSpec?: boolean;
}

export interface KanbanProps {
  columns: KanbanColumn[];
  cards: KanbanCard[];
  initialVisiblePerColumn?: number;
  shipDateLabel?: string;
  onCardMove?: (cardId: string, toColumnId: string, fromColumnId: string) => void;
  onCardCreate?: (card: KanbanCard) => void;
  onCardUpdate?: (card: KanbanCard) => void;
  onCardDelete?: (cardId: string) => void;
  class?: string;
}

interface MoveToastState {
  cardId: string;
  cardTitle: string;
  fromColumnId: string;
  toColumnId: string;
  toColumnTitle: string;
  shipLabel: string;
}

function parseDayNumber(dateStr: string): number {
  const m = dateStr.match(/\d+/);
  return m ? Number(m[0]) : 3;
}

function computeShipImpact(
  fromColIdx: number,
  toColIdx: number,
  baseDate: string
): { nextDate: string; deltaDays: number } {
  const diff = toColIdx - fromColIdx;
  const deltaDays = diff > 0 ? -diff : diff < 0 ? Math.abs(diff) : 0;
  const baseDay = parseDayNumber(baseDate);
  const shiftedDay = Math.max(1, Math.min(28, baseDay + deltaDays));
  const month = baseDate.replace(/\d+/g, "").trim() || "Dec";
  return {
    nextDate: `${shiftedDay} ${month}`,
    deltaDays,
  };
}

/**
 * Interactive Solid 2.0 Kanban Board with KPI summary cards, WIP limit alerts,
 * segmented effort bars, drag-and-drop ship-date impact preview, Undo toast,
 * stream filtering, grouping, collapsible columns, and inline task creation.
 */
/** A dropdown's trigger drawn as a small Button: the trigger itself is this button (a Button inside the trigger's own button is invalid HTML). */
const TriggerButton = (p: ComponentProps<typeof Button>) => <Button variant="default" size="sm" {...p} />;

export function Kanban(props: KanbanProps) {
  const [cards, setCards] = createSignal<KanbanCard[]>(() => props.cards);
  const [searchQuery, setSearchQuery] = createSignal("");
  const [selectedStream, setSelectedStream] = createSignal<string>("all");
  const [groupBy, setGroupBy] = createSignal<"status" | "stream">("status");
  const [expandedCols, setExpandedCols] = createSignal<Record<string, boolean>>({});
  const [draggingCardId, setDraggingCardId] = createSignal<string | null>(null);
  const [dragOverColId, setDragOverColId] = createSignal<string | null>(null);
  const [moveToast, setMoveToast] = createSignal<MoveToastState | null>(null);

  // New Task Modal state
  const [newModalOpen, setNewModalOpen] = createSignal(false);
  const [draftTitle, setDraftTitle] = createSignal("");
  const [draftStream, setDraftStream] = createSignal("iOS");
  const [draftColId, setDraftColId] = createSignal(() => props.columns[0]?.id ?? "backlog");
  const [draftDays, setDraftDays] = createSignal("3");
  const [draftDate, setDraftDate] = createSignal("5 Dec");
  const [draftOnPath, setDraftOnPath] = createSignal(true);
  const [draftBlocked, setDraftBlocked] = createSignal(false);

  // The card is marked as dragged one frame after the drag starts, so that the browser's drag picture is the plain card. A drop can
  // come before that frame, and a card that moved column gets no dragend: ending the drag must take the waiting mark away too.
  let dragFrame = 0;
  const startDrag = (id: string) => {
    cancelAnimationFrame(dragFrame);
    dragFrame = requestAnimationFrame(() => setDraggingCardId(id));
  };
  const endDrag = () => {
    cancelAnimationFrame(dragFrame);
    setDraggingCardId(null);
    setDragOverColId(null);
  };
  onCleanup(() => {
    if (dragFrame) cancelAnimationFrame(dragFrame);
  });

  // Card Detail Modal state
  const [editingCard, setEditingCard] = createSignal<KanbanCard | null>(null);

  // Sync incoming cards prop if parent updates it
  createEffect(
    () => props.cards,
    (next) => {
      setCards(next);
    }
  );

  const streams = createMemo(() => {
    const set = new Set<string>();
    for (const c of cards()) set.add(c.stream);
    return Array.from(set);
  });

  const filteredCards = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    const stream = selectedStream();
    return cards().filter((c) => {
      if (stream !== "all" && c.stream !== stream) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.key.toLowerCase().includes(q) ||
        c.stream.toLowerCase().includes(q) ||
        c.assignee.name.toLowerCase().includes(q)
      );
    });
  });

  const activeColumns = createMemo<KanbanColumn[]>(() => {
    if (groupBy() === "status") return props.columns;
    const palette = ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899"];
    return streams().map((s, idx) => ({
      id: `stream:${s}`,
      title: s,
      color: palette[idx % palette.length],
    }));
  });

  const getColumnCards = (colId: string) => {
    if (groupBy() === "stream" && colId.startsWith("stream:")) {
      const streamName = colId.slice("stream:".length);
      return filteredCards().filter((c) => c.stream === streamName);
    }
    return filteredCards().filter((c) => c.columnId === colId);
  };

  const getVisibleLimit = () => props.initialVisiblePerColumn ?? 3;

  const moveCard = (cardId: string, targetColId: string) => {
    const current = cards().find((c) => c.id === cardId);
    if (!current) return;

    if (groupBy() === "stream" && targetColId.startsWith("stream:")) {
      const nextStream = targetColId.slice("stream:".length);
      if (current.stream === nextStream) return;
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, stream: nextStream } : c))
      );
      return;
    }

    if (current.columnId === targetColId) return;
    const fromIdx = props.columns.findIndex((col) => col.id === current.columnId);
    const toIdx = props.columns.findIndex((col) => col.id === targetColId);
    const toCol = props.columns[toIdx];
    const impact = computeShipImpact(fromIdx, toIdx, current.targetDate);
    const prevColId = current.columnId;

    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              columnId: targetColId,
              targetDate: toCol?.doneMetricLabel ? "done" : impact.nextDate,
            }
          : c
      )
    );
    props.onCardMove?.(cardId, targetColId, prevColId);

    setMoveToast({
      cardId: current.id,
      cardTitle: current.title,
      fromColumnId: prevColId,
      toColumnId: targetColId,
      toColumnTitle: toCol?.title ?? targetColId,
      shipLabel: toCol?.doneMetricLabel ? "done" : impact.nextDate,
    });
  };

  const undoLastMove = () => {
    const toast = moveToast();
    if (!toast) return;
    setCards((prev) =>
      prev.map((c) => (c.id === toast.cardId ? { ...c, columnId: toast.fromColumnId } : c))
    );
    props.onCardMove?.(toast.cardId, toast.fromColumnId, toast.toColumnId);
    setMoveToast(null);
  };

  const handleCreateTask = () => {
    const title = draftTitle().trim();
    if (!title) return;
    const total = Math.max(1, Number(draftDays()) || 3);
    const newCard: KanbanCard = {
      id: `k_${Date.now()}`,
      key: `PLT-${240 + cards().length}`,
      title,
      columnId: draftColId(),
      stream: draftStream().trim() || "iOS",
      completedDays: 0,
      totalDays: total,
      targetDate: draftDate().trim() || "5 Dec",
      assignee: { name: "Maya Chen", initials: "MC", color: "#3b82f6" },
      onPathToLaunch: draftOnPath(),
      blocked: draftBlocked(),
      hasSpec: true,
    };
    setCards((prev) => [newCard, ...prev]);
    props.onCardCreate?.(newCard);
    setDraftTitle("");
    setDraftBlocked(false);
    setNewModalOpen(false);
  };

  const draggedCard = createMemo(() => {
    const id = draggingCardId();
    return id ? cards().find((c) => c.id === id) ?? null : null;
  });

  const openTaskCount = createMemo(() => {
    const lastCol = props.columns[props.columns.length - 1];
    return cards().filter((c) => c.columnId !== lastCol?.id).length;
  });

  return (
    <div ref={motionEnter()} class={_CN("relative flex flex-col gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-3.5 shadow-xs", props.class)}>
      {/* Top Workspace Bar */}
      <div class="flex flex-col gap-2.5 border-b border-border-subtle/80 pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="shrink-0">
          <div class="flex items-center gap-2">
            <h3 class="text-base font-bold tracking-tight text-text-primary">
              Sprint Board
            </h3>
            <span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-success-subtle-border bg-success-subtle-bg px-2 py-0.5 text-[11px] font-medium text-success-subtle-text">
              <span class="h-1.5 w-1.5 rounded-full bg-success-500" />
              On track
            </span>
          </div>
          <p class="mt-0.5 text-xs text-text-secondary">
            {openTaskCount()} tasks open · Ships{" "}
            <span class="font-medium text-text-primary">{props.shipDateLabel ?? "Thu 3 Dec"}</span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 lg:flex-nowrap">
          <div class="w-40 shrink-0 sm:w-44">
            <Input.Field
              value={searchQuery()}
              onInput={(e) => setSearchQuery(e.currentTarget.value)}
              placeholder="Search key, title..."
              aria-label="Search kanban tasks"
            />
          </div>

          <Dropdown>
            <DropdownTrigger as={TriggerButton} class="shrink-0 whitespace-nowrap">
                Group: {groupBy() === "status" ? "Status" : "Stream"}
            </DropdownTrigger>
            <DropdownContent>
              <DropdownItem onClick={() => setGroupBy("status")}>Group by Status</DropdownItem>
              <DropdownItem onClick={() => setGroupBy("stream")}>Group by Stream</DropdownItem>
            </DropdownContent>
          </Dropdown>

          <Dropdown>
            <DropdownTrigger as={TriggerButton} class="shrink-0 whitespace-nowrap">
                {selectedStream() === "all" ? "All streams" : selectedStream()}
            </DropdownTrigger>
            <DropdownContent>
              <DropdownItem onClick={() => setSelectedStream("all")}>All streams</DropdownItem>
              <For each={streams()}>
                {(s) => (
                  <DropdownItem onClick={() => setSelectedStream(s)}>{s}</DropdownItem>
                )}
              </For>
            </DropdownContent>
          </Dropdown>

          <Button variant="primary" size="sm" class="shrink-0 whitespace-nowrap" onClick={() => setNewModalOpen(true)}>
            + New task
          </Button>
        </div>
      </div>

      {/* Kanban Columns inside HorizontalSlider */}
      <HorizontalSlider.Root
        variant="scroll"
        layout="overlay"
        gap={12}
        scrollStep={256}
        hideScrollbar={true}
        showNavigation="never"
        itemCount={activeColumns().length}
      >
        <HorizontalSlider.Viewport>
          <HorizontalSlider.Track class="items-stretch">
        <For each={activeColumns()}>
          {(col) => {
            const colCards = () => getColumnCards(col.id);
            const isExpanded = () => !!expandedCols()[col.id];
            const limit = () => getVisibleLimit();
            const visibleCards = () =>
              isExpanded() ? colCards() : colCards().slice(0, limit());
            const hiddenCount = () => Math.max(0, colCards().length - limit());
            const isDropTarget = () => dragOverColId() === col.id && draggingCardId() !== null;

            const impactPreview = createMemo(() => {
              const card = draggedCard();
              if (!card || !isDropTarget() || groupBy() !== "status") return null;
              const fromIdx = props.columns.findIndex((c) => c.id === card.columnId);
              const toIdx = props.columns.findIndex((c) => c.id === col.id);
              if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return null;
              return computeShipImpact(fromIdx, toIdx, card.targetDate);
            });

            return (
              <div
                // a card let go in the moment it arrives is taken too: some browsers ask only once before the drop
                onDragEnter={(e) => e.preventDefault()}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
                  if (dragOverColId() !== col.id) setDragOverColId(col.id);
                }}
                onDragLeave={(e) => {
                  const next = e.relatedTarget as Node | null;
                  if (next && e.currentTarget.contains(next)) return;
                  if (dragOverColId() === col.id) setDragOverColId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const cardId = draggingCardId() ?? e.dataTransfer?.getData("text/plain");
                  if (cardId) moveCard(cardId, col.id);
                  endDrag();
                }}
                class={_CN(
                  "flex min-h-[340px] w-[244px] shrink-0 flex-col rounded-xl border p-2.5 transition-[background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isDropTarget()
                    ? "border-primary-500 bg-primary-subtle-bg/35 shadow-sm"
                    : "border-border-subtle/70 bg-bg-surface-2/35"
                )}
              >
                {/* Column Header */}
                <div class="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <div class="flex min-w-0 items-center gap-1.5">
                    <span
                      class="h-2 w-2 shrink-0 rounded-full"
                      style={{ "background-color": col.color }}
                    />
                    <span class="truncate whitespace-nowrap text-xs font-semibold text-text-primary">{col.title}</span>
                    <span
                      class={_CN(
                        "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-colors duration-200",
                        isDropTarget()
                          ? "bg-primary-500 text-white"
                          : "bg-bg-surface text-text-secondary border border-border-subtle"
                      )}
                    >
                      {colCards().length}
                    </span>
                  </div>
                </div>

                {/* Live Ship-Date Impact Popover while dragging over column */}
                <Show when={impactPreview()}>
                  {(imp) => (
                    <div class="mb-2 rounded-lg border border-primary-subtle-border bg-bg-surface px-2.5 py-1.5 text-[11px] shadow-md">
                      <div class="flex items-center gap-1.5 font-medium text-text-primary">
                        <span
                          class="h-1.5 w-1.5 rounded-full"
                          style={{ "background-color": col.color }}
                        />
                        {col.title}
                      </div>
                      <div class="mt-0.5 flex items-center gap-1.5 text-text-secondary">
                        <span>Ships {draggedCard()?.targetDate} →</span>
                        <span class="font-semibold text-text-primary">{imp().nextDate}</span>
                        <span
                          class={_CN(
                            "rounded px-1 py-0.2 font-mono text-[10px] font-semibold",
                            imp().deltaDays < 0
                              ? "bg-success-subtle-bg text-success-subtle-text"
                              : "bg-warning-subtle-bg text-warning-subtle-text"
                          )}
                        >
                          {imp().deltaDays > 0 ? `+${imp().deltaDays}d` : `${imp().deltaDays}d`}
                        </span>
                      </div>
                    </div>
                  )}
                </Show>

                {/* Cards List */}
                <div class="flex flex-1 flex-col gap-2">
                  <For each={visibleCards()}>
                    {(card) => {
                      const isOverEstimated = () => card.completedDays > card.totalDays;
                      const segmentTotal = () => Math.min(10, Math.max(card.totalDays, card.completedDays, 1));
                      const filledCount = () => Math.min(segmentTotal(), card.completedDays);
                      const isDragging = () => draggingCardId() === card.id;

                      return (
                        <div
                          draggable="true"
                          onDragStart={(e) => {
                            e.dataTransfer?.setData("text/plain", card.id);
                            if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                            startDrag(card.id);
                          }}
                          onDragEnd={endDrag}
                          onClick={() => setEditingCard(card)}
                          class={_CN(
                            "group cursor-grab rounded-xl border bg-bg-surface p-3 shadow-2xs will-change-transform transition-[transform,box-shadow,border-color,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-sm active:cursor-grabbing",
                            draggingCardId() !== null && "pointer-events-none",
                            isDragging()
                              ? "border-primary-500 opacity-50 shadow-md"
                              : "border-border-subtle/80"
                          )}
                        >
                          {/* Top Meta */}
                          <div class="flex items-center justify-between gap-1 text-[10px] text-text-tertiary">
                            <div class="flex min-w-0 items-center gap-1">
                              <span
                                class="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ "background-color": col.color }}
                              />
                              <span class="shrink-0 font-mono">{card.key}</span>
                              <span class="shrink-0">·</span>
                              <span class="truncate text-text-secondary">{card.stream}</span>
                            </div>
                            <Show when={card.blocked}>
                              <span class="shrink-0 rounded bg-warning-subtle-bg px-1 py-0.5 text-[9px] font-medium text-warning-subtle-text">
                                Blocked
                              </span>
                            </Show>
                          </div>

                          {/* Card Title */}
                          <div class="mt-1 text-[12px] font-medium leading-snug text-text-primary transition-colors duration-150 group-hover:text-primary-500">
                            {card.title}
                          </div>

                          {/* Segmented Effort Squares */}
                          <div class="mt-2.5 flex items-center justify-between gap-1.5">
                            <div class="flex items-center gap-0.5">
                              <For each={Array.from({ length: segmentTotal() })}>
                                {(_, idx) => {
                                  const isFilled = () => idx() < filledCount();
                                  const isOverflow = () =>
                                    isOverEstimated() && idx() >= card.totalDays;
                                  return (
                                    <span
                                      class="h-1.5 w-1.5 rounded-[2px] transition-colors duration-200"
                                      style={{
                                        "background-color": !isFilled()
                                          ? "var(--color-border-subtle, #e2e8f0)"
                                          : isOverflow()
                                          ? "#ef4444"
                                          : col.color,
                                      }}
                                    />
                                  );
                                }}
                              </For>
                            </div>
                            <span
                              class={_CN(
                                "shrink-0 whitespace-nowrap font-mono text-[10px]",
                                isOverEstimated()
                                  ? "font-semibold text-danger-500"
                                  : "text-text-tertiary"
                              )}
                            >
                              {card.completedDays}/{card.totalDays}d
                            </span>
                          </div>

                          {/* Footer: Assignee, PR, Target Date (no heavy divider) */}
                          <div class="mt-2 flex items-center justify-between gap-1.5">
                            <div class="flex items-center gap-1">
                              <Avatar.Root shape="circle">
                                <Avatar.Container class="h-4.5 w-4.5 border border-border-subtle">
                                  <Avatar.Fallback class="text-[8px]" text={card.assignee.name} />
                                </Avatar.Container>
                              </Avatar.Root>
                              <Show when={card.prNumber}>
                                <span class="inline-flex shrink-0 items-center whitespace-nowrap rounded border border-border-subtle bg-bg-surface-2/80 px-1 py-0.5 font-mono text-[9px] text-text-secondary">
                                  #{card.prNumber}
                                </span>
                              </Show>
                            </div>
                            <span
                              class={_CN(
                                "shrink-0 whitespace-nowrap font-mono text-[10px]",
                                card.targetDate === "done"
                                  ? "font-medium text-success-500"
                                  : "text-text-tertiary"
                              )}
                            >
                              {card.targetDate}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  </For>

                  <Show when={isDropTarget()}>
                    <div class="flex h-16 items-center justify-center rounded-xl border border-dashed border-primary-500/60 bg-primary-subtle-bg/20 text-[11px] font-medium text-primary-500">
                      Release to move here
                    </div>
                  </Show>
                </div>

                {/* Collapse / Expand Overflow */}
                <Show when={hiddenCount() > 0}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setExpandedCols((prev) => ({ ...prev, [col.id]: !isExpanded() }))
                    }
                    class="mt-2 w-full justify-center text-[11px] text-text-secondary"
                  >
                    {isExpanded() ? "Show less ⌃" : `${hiddenCount()} more ⌄`}
                  </Button>
                </Show>
              </div>
            );
          }}
        </For>
          </HorizontalSlider.Track>
        </HorizontalSlider.Viewport>

        {/* Bottom Colored Slider Navigation Controls */}
        <div class="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-2.5">
          <span class="font-mono text-[11px] text-text-tertiary">
            {activeColumns().length} columns · Drag cards across columns
          </span>
          <div class="flex items-center gap-1.5">
            <HorizontalSlider.Previous
              ariaLabel="Scroll columns left"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-950 text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:opacity-35 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 cursor-pointer"
            />
            <HorizontalSlider.Next
              ariaLabel="Scroll columns right"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-950 text-white shadow-xs transition-colors hover:bg-zinc-800 disabled:opacity-35 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 cursor-pointer"
            />
          </div>
        </div>
      </HorizontalSlider.Root>

      {/* Floating Bottom Undo Pill */}
      <Show when={moveToast()}>
        {(toast) => (
          <div class="sticky bottom-3 z-20 mx-auto flex w-fit items-center gap-3 rounded-full border border-border bg-bg-surface/95 px-3.5 py-1.5 text-xs shadow-lg backdrop-blur-sm">
            <span class="inline-flex h-4 w-4 items-center justify-center rounded-full bg-success-subtle-bg text-[10px] font-bold text-success-subtle-text">
              ✓
            </span>
            <span class="text-text-primary">
              <strong class="font-semibold">{toast().cardTitle}</strong> → {toast().toColumnTitle}
            </span>
            <span class="text-text-tertiary">ships {toast().shipLabel}</span>
            <span class="h-3.5 w-px bg-border-subtle" />
            <Button variant="ghost" size="sm" onClick={undoLastMove} class="px-2 py-0.5 text-xs font-semibold text-primary-500">
              Undo
            </Button>
          </div>
        )}
      </Show>

      {/* New Task Modal */}
      <Modal.Root open={newModalOpen()} onOpenChange={setNewModalOpen}>
        <Modal.Body class="max-w-md rounded-2xl border border-border bg-bg-surface p-5 shadow-xl">
          <Modal.Header class="mb-3">
            <Modal.Title class="text-base font-bold text-text-primary">Create Kanban Task</Modal.Title>
            <Modal.Subtitle class="mt-0.5 text-xs text-text-secondary">
              Add a new work item to the sprint board.
            </Modal.Subtitle>
          </Modal.Header>

          <Modal.Content class="flex flex-col gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-text-secondary">Title</label>
              <Input.Field
                value={draftTitle()}
                onInput={(e) => setDraftTitle(e.currentTarget.value)}
                placeholder="e.g. Offline sync conflict resolver"
              />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-medium text-text-secondary">Stream</label>
                <Input.Field
                  value={draftStream()}
                  onInput={(e) => setDraftStream(e.currentTarget.value)}
                  placeholder="iOS, Backend, QA..."
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-text-secondary">Column</label>
                <Dropdown>
                  <DropdownTrigger as={TriggerButton} class="w-full justify-between">
                      {props.columns.find((c) => c.id === draftColId())?.title ?? draftColId()}
                  </DropdownTrigger>
                  <DropdownContent>
                    <For each={props.columns}>
                      {(c) => (
                        <DropdownItem onClick={() => setDraftColId(c.id)}>{c.title}</DropdownItem>
                      )}
                    </For>
                  </DropdownContent>
                </Dropdown>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1 block text-xs font-medium text-text-secondary">Effort (days)</label>
                <Input.Field
                  type="number"
                  value={draftDays()}
                  onInput={(e) => setDraftDays(e.currentTarget.value)}
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-text-secondary">Target Date</label>
                <Input.Field
                  value={draftDate()}
                  onInput={(e) => setDraftDate(e.currentTarget.value)}
                  placeholder="5 Dec"
                />
              </div>
            </div>
            <div class="flex items-center gap-4 pt-1 text-xs text-text-secondary">
              <label class="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={draftOnPath()}
                  onChange={(e) => setDraftOnPath(e.currentTarget.checked)}
                />
                On path to launch
              </label>
              <label class="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={draftBlocked()}
                  onChange={(e) => setDraftBlocked(e.currentTarget.checked)}
                />
                Blocked
              </label>
            </div>
          </Modal.Content>

          <Modal.Footer class="mt-4 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setNewModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateTask}>
              Create task
            </Button>
          </Modal.Footer>
        </Modal.Body>
      </Modal.Root>

      {/* Edit / Inspect Card Modal */}
      <Modal.Root
        open={editingCard() !== null}
        onOpenChange={(open) => {
          if (!open) setEditingCard(null);
        }}
      >
        <Modal.Body class="max-w-md rounded-2xl border border-border bg-bg-surface p-5 shadow-xl">
          <Modal.Header class="mb-3">
            <Modal.Title class="text-base font-bold text-text-primary">
              {editingCard() ? `${editingCard()!.key} · ${editingCard()!.title}` : "Task"}
            </Modal.Title>
            <Modal.Subtitle class="mt-0.5 text-xs text-text-secondary">
              {editingCard() ? `${editingCard()!.stream} · Assigned to ${editingCard()!.assignee.name}` : ""}
            </Modal.Subtitle>
          </Modal.Header>

          <Modal.Content>
            <Show when={editingCard()}>
              {(card) => (
                <div class="flex flex-col gap-3">
                  <div>
                    <label class="mb-1 block text-xs font-medium text-text-secondary">Move to column</label>
                    <div class="flex flex-wrap gap-1.5">
                      <For each={props.columns}>
                        {(col) => (
                          <Button
                            variant={card().columnId === col.id ? "primary" : "default"}
                            size="sm"
                            onClick={() => {
                              moveCard(card().id, col.id);
                              setEditingCard((prev) => (prev ? { ...prev, columnId: col.id } : null));
                            }}
                          >
                            {col.title}
                          </Button>
                        )}
                      </For>
                    </div>
                  </div>

                  <div class="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-surface-2/60 p-3">
                    <div class="text-xs">
                      <div class="font-medium text-text-primary">Logged Effort</div>
                      <div class="text-text-secondary">
                        {card().completedDays} / {card().totalDays} days
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          const nextDays = Math.max(0, card().completedDays - 1);
                          const updated = { ...card(), completedDays: nextDays };
                          setCards((prev) => prev.map((c) => (c.id === card().id ? updated : c)));
                          setEditingCard(updated);
                          props.onCardUpdate?.(updated);
                        }}
                      >
                        -1d
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => {
                          const nextDays = card().completedDays + 1;
                          const updated = { ...card(), completedDays: nextDays };
                          setCards((prev) => prev.map((c) => (c.id === card().id ? updated : c)));
                          setEditingCard(updated);
                          props.onCardUpdate?.(updated);
                        }}
                      >
                        +1d
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Show>
          </Modal.Content>

          <Modal.Footer class="mt-4 flex w-full items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                const c = editingCard();
                if (!c) return;
                setCards((prev) => prev.filter((item) => item.id !== c.id));
                props.onCardDelete?.(c.id);
                setEditingCard(null);
              }}
            >
              Delete
            </Button>
            <Button variant="primary" size="sm" onClick={() => setEditingCard(null)}>
              Done
            </Button>
          </Modal.Footer>
        </Modal.Body>
      </Modal.Root>
    </div>
  );
}
