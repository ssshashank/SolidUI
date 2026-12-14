import { For } from "solid-js";
import { Skeleton } from "../skeleton";

export type DashboardSkeletonProps = {
  class?: string;
};

function StatCardSkeleton() {
  return (
    <div class="flex items-center gap-3 rounded-lg border border-border bg-bg-surface px-4 py-3">
      <Skeleton.Box class="h-10 w-10 shrink-0 rounded" />
      <div class="min-w-0 flex-1 space-y-2">
        <Skeleton.Text width="1/4" lineClass="h-5" />
        <Skeleton.Text width="1/2" lineClass="h-3" />
      </div>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div class="flex flex-col gap-3 rounded-lg border border-border bg-bg-surface px-4 py-4">
      <div class="flex items-center justify-between">
        <Skeleton.Text width="1/4" lineClass="h-4" />
        <Skeleton.Pill width="w-16" />
      </div>
      <div class="flex flex-col gap-2">
        <For each={Array.from({ length: 3 })}>
          {() => (
            <div class="flex items-center justify-between gap-3 px-2 py-2">
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <Skeleton.Circle size="h-8 w-8" />
                <Skeleton.Text width="1/2" lineClass="h-3" />
              </div>
              <Skeleton.Pill width="w-14" />
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export function DashboardSkeleton(props: DashboardSkeletonProps) {
  return (
    <Skeleton.Root class={props.class ?? "flex h-full w-full flex-col gap-3 pb-3"} aria-label="Loading dashboard">
      <div class="flex items-center gap-3 rounded-lg border border-border bg-bg-surface px-4 py-4">
        <Skeleton.Circle size="h-12 w-12" />
        <div class="min-w-0 flex-1 space-y-2">
          <Skeleton.Text width="1/3" lineClass="h-5" />
          <Skeleton.Text width="2/3" lineClass="h-3" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <For each={Array.from({ length: 4 })}>{() => <StatCardSkeleton />}</For>
      </div>

      <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <PanelSkeleton />
        <PanelSkeleton />
      </div>
    </Skeleton.Root>
  );
}
