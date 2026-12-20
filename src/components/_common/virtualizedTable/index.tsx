import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onSettled,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";

export interface VirtualizedTableColumn<T> {
  key: string;
  header: JSX.Element | string;
  width?: string;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  cell: (row: T, index: number) => JSX.Element;
}

export interface VirtualizedTableProps<T> {
  data: T[];
  columns: VirtualizedTableColumn<T>[];
  rowHeight?: number;
  height?: number;
  overscan?: number;
  getRowKey?: (row: T, index: number) => string | number;
  searchable?: boolean;
  searchPlaceholder?: string;
  selectable?: boolean;
  selectedKeys?: (string | number)[];
  onSelectionChange?: (keys: (string | number)[]) => void;
  onRowClick?: (row: T, index: number) => void;
  emptyMessage?: string;
  showStats?: boolean;
  class?: string;
}

export function VirtualizedTable<T extends Record<string, unknown>>(
  props: VirtualizedTableProps<T>
) {
  const [scrollTop, setScrollTop] = createSignal(0);
  const [viewportHeight, setViewportHeight] = createSignal(props.height ?? 380);
  const [searchQuery, setSearchQuery] = createSignal("");
  const [sortKey, setSortKey] = createSignal<string | null>(null);
  const [sortDir, setSortDir] = createSignal<"asc" | "desc">("asc");
  const [internalSelected, setInternalSelected] = createSignal<(string | number)[]>([]);

  let scrollEl: HTMLDivElement | undefined;

  const rowHeight = () => props.rowHeight ?? 42;
  const overscan = () => props.overscan ?? 6;
  const containerHeight = () => props.height ?? 380;

  const selectedSet = createMemo(
    () => new Set(props.selectedKeys ?? internalSelected())
  );

  const resolveKey = (row: T, idx: number): string | number => {
    if (props.getRowKey) return props.getRowKey(row, idx);
    const id = row.id;
    if (typeof id === "string" || typeof id === "number") return id;
    return idx;
  };

  const processedRows = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    let list = props.data;

    if (q) {
      list = list.filter((row) =>
        Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(q))
      );
    }

    const activeSort = sortKey();
    if (activeSort) {
      const col = props.columns.find((c) => c.key === activeSort);
      const dir = sortDir() === "asc" ? 1 : -1;
      list = [...list].sort((a, b) => {
        const av = col?.sortValue ? col.sortValue(a) : (a[activeSort] as string | number);
        const bv = col?.sortValue ? col.sortValue(b) : (b[activeSort] as string | number);
        if (typeof av === "number" && typeof bv === "number") {
          return (av - bv) * dir;
        }
        return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
      });
    }

    return list;
  });

  // Reset scroll to top when filter or sort changes
  createEffect(
    () => [searchQuery(), sortKey(), sortDir()] as const,
    () => {
      if (scrollEl) scrollEl.scrollTop = 0;
      setScrollTop(0);
    }
  );

  onSettled(() => {
    if (!scrollEl || typeof ResizeObserver === "undefined") return;
    setViewportHeight(scrollEl.clientHeight || containerHeight());
    const ro = new ResizeObserver(() => {
      if (scrollEl && scrollEl.clientHeight > 0) {
        setViewportHeight(scrollEl.clientHeight);
      }
    });
    ro.observe(scrollEl);
    return () => ro.disconnect();
  });

  const totalRows = () => processedRows().length;
  const totalHeight = () => totalRows() * rowHeight();

  const windowRange = createMemo(() => {
    const total = totalRows();
    if (total === 0) return { start: 0, end: 0 };
    const rh = rowHeight();
    const visibleCount = Math.ceil((viewportHeight() || containerHeight()) / rh);
    const rawStart = Math.floor(scrollTop() / rh) - overscan();
    const start = Math.max(0, rawStart);
    const end = Math.min(total, start + visibleCount + overscan() * 2);
    return { start, end };
  });

  const visibleSlice = createMemo(() => {
    const { start, end } = windowRange();
    return processedRows()
      .slice(start, end)
      .map((row, offset) => ({
        row,
        index: start + offset,
      }));
  });

  const gridTemplate = createMemo(() => {
    const cols = props.columns.map((c) => c.width ?? "minmax(120px, 1fr)");
    return props.selectable ? `40px ${cols.join(" ")}` : cols.join(" ");
  });

  const toggleSort = (col: VirtualizedTableColumn<T>) => {
    if (!col.sortable) return;
    if (sortKey() === col.key) {
      if (sortDir() === "asc") {
        setSortDir("desc");
      } else {
        setSortKey(null);
      }
    } else {
      setSortKey(col.key);
      setSortDir("asc");
    }
  };

  const updateSelection = (next: (string | number)[]) => {
    if (props.selectedKeys === undefined) {
      setInternalSelected(next);
    }
    props.onSelectionChange?.(next);
  };

  const toggleRowSelection = (key: string | number) => {
    const current = new Set(props.selectedKeys ?? internalSelected());
    if (current.has(key)) current.delete(key);
    else current.add(key);
    updateSelection(Array.from(current));
  };

  return (
    <div
      class={_CN(
        "flex w-full flex-col overflow-hidden rounded-lg border border-border bg-bg-surface text-text-primary",
        props.class
      )}
    >
      {/* Optional Toolbar */}
      <Show when={props.searchable || props.showStats}>
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface px-3 py-2">
          <Show when={props.searchable} fallback={<span />}>
            <input
              type="search"
              value={searchQuery()}
              onInput={(e) => setSearchQuery(e.currentTarget.value)}
              placeholder={props.searchPlaceholder ?? "Filter rows..."}
              class="w-full max-w-[240px] rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-primary-500"
            />
          </Show>
          <Show when={props.showStats}>
            <span class="font-mono text-[11px] tabular-nums text-text-tertiary">
              {visibleSlice().length} DOM rows · {totalRows().toLocaleString()} total
              <Show when={props.selectable && selectedSet().size > 0}>
                {` · ${selectedSet().size} selected`}
              </Show>
            </span>
          </Show>
        </div>
      </Show>

      {/* Scrollable Virtual Viewport */}
      <div
        ref={scrollEl}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        style={{ height: `${containerHeight()}px` }}
        class="relative w-full overflow-auto"
      >
        {/* Sticky Header */}
        <div
          role="row"
          style={{ "grid-template-columns": gridTemplate() }}
          class="sticky top-0 z-20 grid min-w-full border-b border-border bg-bg-surface-2 text-[11px] font-semibold uppercase tracking-wider text-text-tertiary"
        >
          <Show when={props.selectable}>
            <div class="flex items-center justify-center px-2 py-2.5">
              <span class="sr-only">Select</span>
            </div>
          </Show>
          <For each={props.columns}>
            {(col) => (
              <div
                class={_CN(
                  "flex items-center gap-1 px-3 py-2.5 select-none",
                  col.align === "right"
                    ? "justify-end text-right"
                    : col.align === "center"
                      ? "justify-center text-center"
                      : "justify-start text-left",
                  col.sortable ? "cursor-pointer hover:text-text-primary" : ""
                )}
                onClick={() => toggleSort(col)}
              >
                <span class="truncate">{col.header}</span>
                <Show when={col.sortable}>
                  <span class="font-mono text-[10px] text-primary-700 dark:text-primary-400">
                    {sortKey() === col.key ? (sortDir() === "asc" ? "↑" : "↓") : "↕"}
                  </span>
                </Show>
              </div>
            )}
          </For>
        </div>

        {/* Virtualized Body */}
        <Show
          when={totalRows() > 0}
          fallback={
            <div class="flex h-40 items-center justify-center text-xs text-text-tertiary">
              {props.emptyMessage ?? "No matching rows."}
            </div>
          }
        >
          <div style={{ height: `${totalHeight()}px` }} class="relative min-w-full">
            <div
              style={{
                transform: `translateY(${windowRange().start * rowHeight()}px)`,
              }}
              class="absolute inset-x-0 top-0"
            >
              <For each={visibleSlice()}>
                {(item) => {
                  const rowKey = resolveKey(item.row, item.index);
                  const isSelected = () => selectedSet().has(rowKey);
                  return (
                    <div
                      role="row"
                      data-row-index={item.index}
                      onClick={() => props.onRowClick?.(item.row, item.index)}
                      style={{
                        height: `${rowHeight()}px`,
                        "grid-template-columns": gridTemplate(),
                      }}
                      class={_CN(
                        "grid min-w-full items-center border-b border-border-subtle text-xs transition-colors",
                        isSelected()
                          ? "bg-primary-subtle-bg/60 text-text-primary"
                          : "hover:bg-bg-surface-2/60 text-text-secondary",
                        props.onRowClick ? "cursor-pointer" : ""
                      )}
                    >
                      <Show when={props.selectable}>
                        <div
                          class="flex items-center justify-center px-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected()}
                            aria-label={`Select row ${item.index + 1}`}
                            onChange={() => toggleRowSelection(rowKey)}
                            class="h-3.5 w-3.5 accent-primary-500 cursor-pointer"
                          />
                        </div>
                      </Show>
                      <For each={props.columns}>
                        {(col) => (
                          <div
                            class={_CN(
                              "truncate px-3",
                              col.align === "right"
                                ? "text-right"
                                : col.align === "center"
                                  ? "text-center"
                                  : "text-left"
                            )}
                          >
                            {col.cell(item.row, item.index)}
                          </div>
                        )}
                      </For>
                    </div>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}

export default VirtualizedTable;
