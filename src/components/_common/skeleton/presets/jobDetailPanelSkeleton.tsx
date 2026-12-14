import { For } from "solid-js";
import { Skeleton } from "../skeleton";

export type JobDetailPanelSkeletonProps = {
  class?: string;
};

function SectionBlockSkeleton() {
  return (
    <div class="mb-5 space-y-2.5">
      <div class="flex items-center gap-2">
        <Skeleton.Box class="h-3.5 w-3.5" />
        <Skeleton.Text width="1/4" lineClass="h-4" />
      </div>
      <Skeleton.Text lines={3} width="full" lineClass="h-3" />
    </div>
  );
}

export function JobDetailPanelSkeleton(props: JobDetailPanelSkeletonProps) {
  return (
    <Skeleton.Root
      class={props.class ?? "flex h-full w-full flex-col rounded-lg border border-border bg-bg-surface"}
      aria-label="Loading job details"
    >
      <header class="shrink-0 border-b border-border-subtle px-5 pb-4 pt-5">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 flex-1 gap-3">
            <Skeleton.Circle size="h-12 w-12" />
            <div class="min-w-0 flex-1 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <Skeleton.Text width="1/2" lineClass="h-5" />
                <Skeleton.Pill width="w-16" />
              </div>
              <Skeleton.Text width="2/3" lineClass="h-3" />
            </div>
          </div>
          <div class="flex shrink-0 gap-2">
            <Skeleton.Box class="h-8 w-20" />
            <Skeleton.Box class="h-8 w-8" />
          </div>
        </div>
      </header>
      <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4">
        <div class="mb-5 grid grid-cols-2 gap-4 rounded-lg border border-border-subtle bg-bg-surface-2/60 px-4 py-3 sm:grid-cols-3">
          <For each={Array.from({ length: 6 })}>
            {() => (
              <div class="min-w-0 space-y-1">
                <Skeleton.Text width="1/2" lineClass="h-2.5" />
                <Skeleton.Text width="3/4" lineClass="h-3.5" />
              </div>
            )}
          </For>
        </div>
        <SectionBlockSkeleton />
        <SectionBlockSkeleton />
      </div>
    </Skeleton.Root>
  );
}
