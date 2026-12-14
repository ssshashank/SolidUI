import { For, Show } from "solid-js";
import { Skeleton } from "../skeleton";

export type SidebarSkeletonProps = {
  class?: string;
  actionItems?: number;
  toolItems?: number;
  showHeader?: boolean;
  showTools?: boolean;
};

function SidebarMenuItemSkeleton() {
  return (
    <li class="flex items-center gap-2 rounded p-1.5">
      <div class="skeleton-shimmer h-7 w-7 shrink-0 rounded" aria-hidden="true" />
      <div class="skeleton-shimmer h-3.5 flex-1 rounded" aria-hidden="true" />
    </li>
  );
}

function SidebarSectionSkeleton(props: { labelWidth?: string; itemCount: number }) {
  return (
    <div class="my-2">
      <div
        class={`skeleton-shimmer mb-3 h-2.5 rounded ${props.labelWidth ?? "w-14"}`}
        aria-hidden="true"
      />
      <ul class="-mt-2 space-y-1">
        <For each={Array.from({ length: props.itemCount })}>{() => <SidebarMenuItemSkeleton />}</For>
      </ul>
    </div>
  );
}

export function SidebarSkeleton(props: SidebarSkeletonProps) {
  const actionCount = () => props.actionItems ?? 3;
  const toolCount = () => props.toolItems ?? 3;
  const showHeader = () => props.showHeader ?? true;
  const showTools = () => props.showTools ?? true;

  return (
    <Skeleton.Root class={props.class ?? "w-full"} aria-label="Loading sidebar">
      <Show when={showHeader()}>
        <div class="w-full rounded border border-border-subtle bg-bg-surface p-1">
          <div class="skeleton-shimmer-brand flex h-10 w-full items-center gap-3 rounded px-2">
            <div class="skeleton-shimmer h-8 w-8 shrink-0 rounded" aria-hidden="true" />
            <div class="skeleton-shimmer h-3.5 w-20 rounded" aria-hidden="true" />
          </div>
          <div class="mt-1 pl-5">
            <div class="skeleton-shimmer h-3 w-28 rounded" aria-hidden="true" />
          </div>
        </div>
      </Show>

      <SidebarSectionSkeleton itemCount={actionCount()} />

      <Show when={showTools()}>
        <SidebarSectionSkeleton labelWidth="w-10" itemCount={toolCount()} />
      </Show>
    </Skeleton.Root>
  );
}
