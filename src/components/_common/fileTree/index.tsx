import { animate } from "motion";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onSettled,
  Show,
} from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";

export interface FileTreeNode {
  id: string;
  name: string;
  type: "folder" | "file";
  badge?: string;
  icon?: JSX.Element;
  children?: FileTreeNode[];
}

export interface FileTreeProps {
  nodes: FileTreeNode[];
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selectedId?: string;
  defaultSelectedId?: string;
  onSelect?: (node: FileTreeNode) => void;
  showIndentGuides?: boolean;
  class?: string;
  style?: string;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_SHRINK: [number, number, number, number] = [0.32, 0.72, 0, 1];

function isReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function FolderGlyph(props: { open: boolean }) {
  return (
    <Show
      when={props.open}
      fallback={
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 text-primary-500" aria-hidden="true">
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
        </svg>
      }
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 text-primary-400" aria-hidden="true">
        <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
      </svg>
    </Show>
  );
}

function FileGlyph(props: { name: string }) {
  const accentClass = () => {
    const lower = props.name.toLowerCase();
    if (lower.endsWith(".tsx") || lower.endsWith(".ts")) return "text-info-500";
    if (lower.endsWith(".css")) return "text-primary-400";
    if (lower.endsWith(".json")) return "text-warning-500";
    if (lower.endsWith(".md")) return "text-success-500";
    return "text-text-tertiary";
  };

  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={_CN("shrink-0", accentClass())} aria-hidden="true">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

interface TreeBranchProps {
  node: FileTreeNode;
  depth: number;
  expandedSet: () => Set<string>;
  selectedId: () => string | undefined;
  showIndentGuides: () => boolean;
  onToggleExpand: (id: string, force?: boolean) => void;
  onSelect: (node: FileTreeNode) => void;
}

function TreeBranch(props: TreeBranchProps) {
  let rowRef: HTMLButtonElement | undefined;
  let groupRef: HTMLDivElement | undefined;

  const isFolder = () => props.node.type === "folder";
  const isExpanded = () => isFolder() && props.expandedSet().has(props.node.id);
  const isSelected = () => props.selectedId() === props.node.id;

  const [closing, setClosing] = createSignal(false);
  let wasOpen = false;

  onSettled(() => {
    if (rowRef) return attachMotionPress(rowRef);
  });

  // Keep branch mounted during shrink animation before unmounting children
  createEffect(
    () => isExpanded(),
    (open) => {
      if (open) {
        wasOpen = true;
        setClosing(false);
        return;
      }
      if (!wasOpen) return;
      setClosing(true);
      const delay = isReducedMotion() ? 80 : 210;
      const timer = setTimeout(() => {
        wasOpen = false;
        setClosing(false);
      }, delay);
      return () => clearTimeout(timer);
    }
  );

  // Drive Motion expand / shrink animation on folder children container
  let prevOpen: boolean | undefined;
  createEffect(
    () => [isExpanded() || closing(), isExpanded()] as const,
    ([isMounted, open]) => {
      if (!isMounted || !groupRef || isServer) {
        if (!isMounted && prevOpen === undefined) {
          prevOpen = open;
        }
        return;
      }
      // Skip initial animation on first mount if already expanded
      if (prevOpen === undefined) {
        prevOpen = open;
        groupRef.style.height = open ? "auto" : "0px";
        groupRef.style.opacity = open ? "1" : "0";
        return;
      }
      if (prevOpen === open) return;
      prevOpen = open;

      const el = groupRef;
      const reduced = isReducedMotion();

      if (reduced) {
        el.style.height = open ? "auto" : "0px";
        const anim = animate(el, { opacity: open ? [0, 1] : [1, 0] }, { duration: 0.08, ease: EASE_OUT });
        return () => anim.stop();
      }

      if (open) {
        el.style.height = "auto";
        const targetHeight = el.scrollHeight;
        el.style.height = "0px";
        const anim = animate(
          el,
          {
            height: [0, targetHeight],
            opacity: [0, 1],
            y: [-4, 0],
          },
          { duration: 0.24, ease: EASE_OUT }
        );
        void anim.finished.then(() => {
          if (el && isExpanded()) el.style.height = "auto";
        });
        return () => anim.stop();
      }

      const startHeight = el.scrollHeight || el.getBoundingClientRect().height;
      const anim = animate(
        el,
        {
          height: [startHeight, 0],
          opacity: [1, 0],
          y: [0, -4],
        },
        { duration: 0.2, ease: EASE_SHRINK }
      );
      return () => anim.stop();
    }
  );

  const handleClick = () => {
    if (isFolder()) {
      props.onToggleExpand(props.node.id);
    }
    props.onSelect(props.node);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isFolder()) return;
    if (e.key === "ArrowRight" && !isExpanded()) {
      e.preventDefault();
      props.onToggleExpand(props.node.id, true);
    } else if (e.key === "ArrowLeft" && isExpanded()) {
      e.preventDefault();
      props.onToggleExpand(props.node.id, false);
    }
  };

  return (
    <div
      role="treeitem"
      aria-expanded={isFolder() ? (isExpanded() ? "true" : "false") : undefined}
      aria-selected={isSelected() ? "true" : "false"}
    >
      <button
        ref={rowRef}
        type="button"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        style={{ "padding-left": `${props.depth * 14 + 8}px` }}
        class={_CN(
          "group flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs transition-[background-color,color] duration-[140ms] ease-[var(--ease-out)] cursor-pointer select-none",
          isSelected()
            ? "bg-primary-subtle-bg font-medium text-primary-600 dark:text-primary-300"
            : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary"
        )}
      >
        {/* Expand/shrink chevron for folders, spacer for files */}
        <Show
          when={isFolder()}
          fallback={<span class="w-3.5 shrink-0" aria-hidden="true" />}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class={_CN(
              "w-3.5 shrink-0 text-text-tertiary transition-transform duration-[180ms] ease-[var(--ease-out)]",
              isExpanded() ? "rotate-90 text-text-primary" : "rotate-0"
            )}
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Show>

        <Show
          when={props.node.icon}
          fallback={
            isFolder() ? (
              <FolderGlyph open={isExpanded()} />
            ) : (
              <FileGlyph name={props.node.name} />
            )
          }
        >
          {props.node.icon}
        </Show>

        <span class="min-w-0 flex-1 truncate">{props.node.name}</span>

        <Show when={props.node.badge}>
          <span class="rounded bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-text-tertiary">
            {props.node.badge}
          </span>
        </Show>
      </button>

      <Show when={isFolder() && (isExpanded() || closing()) && (props.node.children?.length ?? 0) > 0}>
        <div
          ref={groupRef}
          role="group"
          class="relative overflow-hidden"
        >
          <Show when={props.showIndentGuides()}>
            <span
              aria-hidden="true"
              style={{ left: `${props.depth * 14 + 14}px` }}
              class="pointer-events-none absolute top-0 bottom-1 w-px bg-border-subtle"
            />
          </Show>
          <div class="space-y-0.5 pt-0.5">
            <For each={props.node.children}>
              {(child) => (
                <TreeBranch
                  node={child}
                  depth={props.depth + 1}
                  expandedSet={props.expandedSet}
                  selectedId={props.selectedId}
                  showIndentGuides={props.showIndentGuides}
                  onToggleExpand={props.onToggleExpand}
                  onSelect={props.onSelect}
                />
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  );
}

export function FileTree(props: FileTreeProps) {
  const [internalExpanded, setInternalExpanded] = createSignal<string[]>(
    props.defaultExpandedIds ?? []
  );
  const [internalSelected, setInternalSelected] = createSignal<string | undefined>(
    props.defaultSelectedId
  );

  const expandedIds = () =>
    props.expandedIds !== undefined ? props.expandedIds : internalExpanded();

  const expandedSet = createMemo(() => new Set(expandedIds()));

  const selectedId = () =>
    props.selectedId !== undefined ? props.selectedId : internalSelected();

  const toggleExpand = (id: string, force?: boolean) => {
    const current = expandedIds();
    const exists = current.includes(id);
    const shouldExpand = force !== undefined ? force : !exists;
    if (shouldExpand === exists) return;

    const next = shouldExpand
      ? [...current, id]
      : current.filter((item) => item !== id);

    if (props.expandedIds === undefined) {
      setInternalExpanded(next);
    }
    props.onExpandedChange?.(next);
  };

  const handleSelect = (node: FileTreeNode) => {
    if (props.selectedId === undefined) {
      setInternalSelected(node.id);
    }
    props.onSelect?.(node);
  };

  return (
    <div
      role="tree"
      aria-label="File tree"
      class={_CN(
        "w-full rounded-lg border border-border bg-bg-surface p-2 text-text-primary",
        props.class,
        props.style
      )}
    >
      <div class="space-y-0.5">
        <For each={props.nodes}>
          {(node) => (
            <TreeBranch
              node={node}
              depth={0}
              expandedSet={expandedSet}
              selectedId={selectedId}
              showIndentGuides={() => props.showIndentGuides ?? true}
              onToggleExpand={toggleExpand}
              onSelect={handleSelect}
            />
          )}
        </For>
      </div>
    </div>
  );
}

export default FileTree;
