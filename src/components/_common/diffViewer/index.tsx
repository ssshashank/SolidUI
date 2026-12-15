import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { _CN } from "../../../utils/cn";
import { Button } from "../button";
import { Input } from "../inputField";
import { Modal } from "../modal";

export interface DiffLine {
  type: "context" | "add" | "del";
  oldLine?: number;
  newLine?: number;
  content: string;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface DiffFile {
  id: string;
  path: string;
  status?: "modified" | "added" | "deleted" | "renamed";
  additions: number;
  deletions: number;
  isLargeOrGenerated?: boolean;
  hunks: DiffHunk[];
}

export interface DiffViewerProps {
  files: DiffFile[];
  title?: string;
  baseRef?: string;
  headRef?: string;
  initialLayout?: "unified" | "split";
  class?: string;
}

/**
 * GitHub-style Solid 2.0 Code Diff Viewer with Split/Unified layout toggle,
 * file tree sidebar, per-file "Viewed" review progress ring, smart collapse for
 * generated/lockfiles, and keyboard navigation (j/k, v, s, ?).
 */
export function DiffViewer(props: DiffViewerProps) {
  const [layout, setLayout] = createSignal<"unified" | "split">(
    () => props.initialLayout ?? "unified"
  );
  const [searchQuery, setSearchQuery] = createSignal("");
  const [activeFileId, setActiveFileId] = createSignal<string>(() => props.files[0]?.id ?? "");
  const [viewedIds, setViewedIds] = createSignal<Record<string, boolean>>({});
  const [collapsedIds, setCollapsedIds] = createSignal<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const f of props.files) {
      if (f.isLargeOrGenerated) initial[f.id] = true;
    }
    return initial;
  });
  const [shortcutsOpen, setShortcutsOpen] = createSignal(false);

  const filteredFiles = createMemo(() => {
    const q = searchQuery().trim().toLowerCase();
    if (!q) return props.files;
    return props.files.filter((f) => f.path.toLowerCase().includes(q));
  });

  const totals = createMemo(() => {
    let add = 0;
    let del = 0;
    let viewed = 0;
    for (const f of props.files) {
      add += f.additions;
      del += f.deletions;
      if (viewedIds()[f.id]) viewed++;
    }
    return { add, del, viewed, total: props.files.length };
  });

  const progressRatio = () =>
    totals().total > 0 ? totals().viewed / totals().total : 0;

  const toggleViewed = (id: string) => {
    setViewedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCollapsed = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllCollapsed = (collapsed: boolean) => {
    const next: Record<string, boolean> = {};
    for (const f of props.files) next[f.id] = collapsed;
    setCollapsedIds(next);
  };

  onSettled(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const list = filteredFiles();
      if (list.length === 0) return;
      const idx = Math.max(
        0,
        list.findIndex((f) => f.id === activeFileId())
      );

      if (e.key === "j") {
        const next = list[Math.min(list.length - 1, idx + 1)];
        if (next) setActiveFileId(next.id);
      } else if (e.key === "k") {
        const prev = list[Math.max(0, idx - 1)];
        if (prev) setActiveFileId(prev.id);
      } else if (e.key === "v") {
        const current = list[idx];
        if (current) toggleViewed(current.id);
      } else if (e.key === "s") {
        setLayout((l) => (l === "unified" ? "split" : "unified"));
      } else if (e.key === "?") {
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const buildSplitRows = (lines: DiffLine[]) => {
    const rows: { left?: DiffLine; right?: DiffLine }[] = [];
    let i = 0;
    while (i < lines.length) {
      const curr = lines[i];
      if (curr.type === "context") {
        rows.push({ left: curr, right: curr });
        i++;
      } else if (curr.type === "del") {
        const next = lines[i + 1];
        if (next && next.type === "add") {
          rows.push({ left: curr, right: next });
          i += 2;
        } else {
          rows.push({ left: curr });
          i++;
        }
      } else {
        rows.push({ right: curr });
        i++;
      }
    }
    return rows;
  };

  return (
    <div class={_CN("flex flex-col overflow-hidden rounded-2xl border border-border bg-bg-surface shadow-xs", props.class)}>
      {/* Top Header Bar */}
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface-2/50 px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="text-sm font-semibold text-text-primary">
            {props.title ?? "Diff Viewer"}
          </span>
          <Show when={props.baseRef && props.headRef}>
            <span class="rounded-md border border-border-subtle bg-bg-surface px-2 py-0.5 font-mono text-[11px] text-text-secondary">
              {props.baseRef} ← {props.headRef}
            </span>
          </Show>
          <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            +{totals().add}
          </span>
          <span class="font-mono text-[11px] text-rose-600 dark:text-rose-400">
            -{totals().del}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          {/* Review Progress Ring */}
          <div class="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-surface px-2.5 py-1 text-[11px] text-text-secondary">
            <svg width="14" height="14" viewBox="0 0 20 20" class="-rotate-90" aria-hidden="true">
              <circle
                cx="10"
                cy="10"
                r="7"
                fill="none"
                stroke="var(--color-border-subtle)"
                stroke-width="2.5"
              />
              <circle
                cx="10"
                cy="10"
                r="7"
                fill="none"
                stroke="var(--color-success-500, #10b981)"
                stroke-width="2.5"
                stroke-dasharray="43.98"
                stroke-dashoffset={43.98 * (1 - progressRatio())}
                stroke-linecap="round"
              />
            </svg>
            <span class="font-mono tabular-nums">
              {totals().viewed}/{totals().total} viewed
            </span>
          </div>

          <div class="inline-flex rounded-lg border border-border bg-bg-surface p-0.5">
            <Button
              variant={layout() === "unified" ? "primary" : "ghost"}
              size="sm"
              onClick={() => setLayout("unified")}
              class="px-2 py-0.5 text-[11px]"
            >
              Unified
            </Button>
            <Button
              variant={layout() === "split" ? "primary" : "ghost"}
              size="sm"
              onClick={() => setLayout("split")}
              class="px-2 py-0.5 text-[11px]"
            >
              Split
            </Button>
          </div>

          <Button variant="ghost" size="sm" onClick={() => setAllCollapsed(false)} class="px-2 py-1 text-[11px]">
            Expand all
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAllCollapsed(true)} class="px-2 py-1 text-[11px]">
            Collapse
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            class="px-2 py-1 font-mono text-[11px]"
          >
            ?
          </Button>
        </div>
      </div>

      {/* Main Body: File Sidebar + Diff List */}
      <div class="grid min-h-[420px] grid-cols-1 lg:grid-cols-[240px_1fr]">
        {/* Left File Tree Sidebar */}
        <aside class="flex flex-col border-b border-border-subtle bg-bg-surface-2/30 p-3 lg:border-r lg:border-b-0">
          <div class="mb-2.5">
            <Input.Field
              value={searchQuery()}
              onInput={(e) => setSearchQuery(e.currentTarget.value)}
              placeholder="Filter files..."
              aria-label="Filter changed files"
            />
          </div>

          <div class="flex flex-col gap-1 overflow-y-auto">
            <For each={filteredFiles()}>
              {(file) => {
                const isActive = () => activeFileId() === file.id;
                const isViewed = () => !!viewedIds()[file.id];
                return (
                  <button
                    type="button"
                    onClick={() => setActiveFileId(file.id)}
                    class={_CN(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors cursor-pointer",
                      isActive()
                        ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                        : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
                    )}
                  >
                    <div class="flex min-w-0 items-center gap-1.5">
                      <span
                        class={_CN(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          isViewed() ? "bg-emerald-500" : "bg-text-tertiary/60"
                        )}
                      />
                      <span class={_CN("truncate font-mono text-[11px]", isViewed() && "line-through opacity-70")}>
                        {file.path.split("/").pop()}
                      </span>
                    </div>
                    <span class="shrink-0 font-mono text-[10px]">
                      <span class="text-emerald-600 dark:text-emerald-400">+{file.additions}</span>{" "}
                      <span class="text-rose-600 dark:text-rose-400">-{file.deletions}</span>
                    </span>
                  </button>
                );
              }}
            </For>
          </div>
        </aside>

        {/* Right Diff Cards */}
        <div class="flex min-w-0 flex-col gap-3 overflow-y-auto p-3.5">
          <For each={filteredFiles()}>
            {(file) => {
              const isCollapsed = () => !!collapsedIds()[file.id];
              const isViewed = () => !!viewedIds()[file.id];
              const isActive = () => activeFileId() === file.id;

              return (
                <div
                  onClick={() => setActiveFileId(file.id)}
                  class={_CN(
                    "overflow-hidden rounded-xl border bg-bg-surface transition-colors",
                    isActive() ? "border-primary-subtle-border" : "border-border-subtle"
                  )}
                >
                  {/* Sticky File Header */}
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/60 px-3 py-2">
                    <div class="flex min-w-0 items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCollapsed(file.id);
                        }}
                        class="px-1.5 py-0.5 font-mono text-[10px]"
                      >
                        {isCollapsed() ? "▸" : "▾"}
                      </Button>
                      <span class="truncate font-mono text-xs font-medium text-text-primary">
                        {file.path}
                      </span>
                      <Show when={file.isLargeOrGenerated}>
                        <span class="rounded bg-bg-surface px-1.5 py-0.5 font-mono text-[9px] text-text-tertiary">
                          generated
                        </span>
                      </Show>
                    </div>

                    <div class="flex items-center gap-2">
                      <span class="font-mono text-[10px]">
                        <span class="text-emerald-600 dark:text-emerald-400">+{file.additions}</span>{" "}
                        <span class="text-rose-600 dark:text-rose-400">-{file.deletions}</span>
                      </span>
                      <Button
                        variant={isViewed() ? "success" : "default"}
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleViewed(file.id);
                        }}
                        class="px-2 py-0.5 text-[11px]"
                      >
                        {isViewed() ? "✓ Viewed" : "Mark viewed"}
                      </Button>
                    </div>
                  </div>

                  {/* Diff Content */}
                  <Show
                    when={!isCollapsed()}
                    fallback={
                      <div class="flex items-center justify-between bg-bg-surface-2/20 px-3 py-2.5 text-xs text-text-secondary">
                        <span>
                          {file.isLargeOrGenerated
                            ? "Generated / lockfile diff collapsed by default."
                            : "Diff collapsed."}
                        </span>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCollapsed(file.id);
                          }}
                          class="px-2.5 py-0.5 text-[11px]"
                        >
                          Show diff
                        </Button>
                      </div>
                    }
                  >
                    <div class="overflow-x-auto font-mono text-[11px] leading-relaxed">
                      <For each={file.hunks}>
                        {(hunk) => (
                          <div class={layout() === "unified" ? "min-w-max" : "w-full"}>
                            <div class="border-y border-border-subtle/60 bg-info-subtle-bg/40 px-3 py-1 text-[10px] text-info-subtle-text">
                              {hunk.header}
                            </div>

                            <Show
                              when={layout() === "unified"}
                              fallback={
                                <div class="divide-y divide-border-subtle/40">
                                  <For each={buildSplitRows(hunk.lines)}>
                                    {(row) => (
                                      <div class="grid grid-cols-2 divide-x divide-border-subtle/60">
                                        <div
                                          class={_CN(
                                            "flex min-w-0 items-stretch",
                                            row.left?.type === "del" && "bg-rose-500/12 text-rose-900 dark:text-rose-200"
                                          )}
                                        >
                                          <span class="w-8 shrink-0 select-none px-1.5 py-0.5 text-right text-[10px] text-text-tertiary">
                                            {row.left?.oldLine ?? ""}
                                          </span>
                                          <span class="min-w-0 flex-1 whitespace-pre-wrap break-words px-2 py-0.5">
                                            {row.left ? `${row.left.type === "del" ? "-" : " "} ${row.left.content}` : " "}
                                          </span>
                                        </div>
                                        <div
                                          class={_CN(
                                            "flex min-w-0 items-stretch",
                                            row.right?.type === "add" && "bg-emerald-500/12 text-emerald-900 dark:text-emerald-200"
                                          )}
                                        >
                                          <span class="w-8 shrink-0 select-none px-1.5 py-0.5 text-right text-[10px] text-text-tertiary">
                                            {row.right?.newLine ?? ""}
                                          </span>
                                          <span class="min-w-0 flex-1 whitespace-pre-wrap break-words px-2 py-0.5">
                                            {row.right ? `${row.right.type === "add" ? "+" : " "} ${row.right.content}` : " "}
                                          </span>
                                        </div>
                                      </div>
                                    )}
                                  </For>
                                </div>
                              }
                            >
                              <For each={hunk.lines}>
                                {(line) => (
                                  <div
                                    class={_CN(
                                      "flex min-w-max items-stretch",
                                      line.type === "add" && "bg-emerald-500/12 text-emerald-900 dark:text-emerald-200",
                                      line.type === "del" && "bg-rose-500/12 text-rose-900 dark:text-rose-200"
                                    )}
                                  >
                                    <span class="w-9 shrink-0 select-none px-1.5 py-0.5 text-right text-[10px] text-text-tertiary">
                                      {line.oldLine ?? ""}
                                    </span>
                                    <span class="w-9 shrink-0 select-none border-r border-border-subtle/50 px-1.5 py-0.5 text-right text-[10px] text-text-tertiary">
                                      {line.newLine ?? ""}
                                    </span>
                                    <span class="w-5 shrink-0 select-none text-center text-text-tertiary">
                                      {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
                                    </span>
                                    <span class="whitespace-pre pr-3 py-0.5">{line.content}</span>
                                  </div>
                                )}
                              </For>
                            </Show>
                          </div>
                        )}
                      </For>
                    </div>
                  </Show>
                </div>
              );
            }}
          </For>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      <Modal.Root open={shortcutsOpen()} onOpenChange={setShortcutsOpen}>
        <Modal.Body class="max-w-sm rounded-2xl border border-border bg-bg-surface p-5 shadow-xl">
          <Modal.Header class="mb-3">
            <Modal.Title class="text-sm font-bold text-text-primary">Diff Viewer Shortcuts</Modal.Title>
            <Modal.Subtitle class="mt-0.5 text-xs text-text-secondary">
              Navigate and review changed files quickly.
            </Modal.Subtitle>
          </Modal.Header>
          <Modal.Content class="space-y-2 text-xs">
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Next / Previous file</span>
              <span class="font-mono text-text-primary">j / k</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Mark active file viewed</span>
              <span class="font-mono text-text-primary">v</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Toggle Split / Unified</span>
              <span class="font-mono text-text-primary">s</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Toggle this help</span>
              <span class="font-mono text-text-primary">?</span>
            </div>
          </Modal.Content>
          <Modal.Footer class="mt-4 flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setShortcutsOpen(false)}>
              Close
            </Button>
          </Modal.Footer>
        </Modal.Body>
      </Modal.Root>
    </div>
  );
}
