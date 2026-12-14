import { For } from "solid-js";
import { Skeleton } from "../skeleton";

export type PipelineCardsSkeletonProps = {
  count?: number;
  class?: string;
};

function PipelineCardSkeleton() {
  return (
    <div class="rounded-md border border-l-4 border-border border-l-primary-500 bg-bg-surface px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0 flex-1 space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <Skeleton.Pill width="w-20" />
            <Skeleton.Text width="1/4" lineClass="h-2.5" />
          </div>
          <Skeleton.Text lines={2} width="3/4" lineClass="h-4" />
          <div class="flex flex-wrap gap-6">
            <Skeleton.Text width="1/4" lineClass="h-3" />
            <Skeleton.Text width="1/4" lineClass="h-3" />
          </div>
        </div>
        <div class="flex w-28 shrink-0 flex-col items-end gap-1">
          <Skeleton.Text width="full" lineClass="h-2" />
          <div class="flex w-full items-center gap-1.5 rounded bg-bg-surface-2 p-1">
            <Skeleton.Circle size="h-7 w-7" />
            <div class="min-w-0 flex-1 space-y-1">
              <Skeleton.Text width="full" lineClass="h-2" />
              <Skeleton.Text width="3/4" lineClass="h-2" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PipelineCardsSkeleton(props: PipelineCardsSkeletonProps) {
  const count = () => props.count ?? 2;

  return (
    <Skeleton.Root class={props.class ?? "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
      <For each={Array.from({ length: count() })}>{() => <PipelineCardSkeleton />}</For>
    </Skeleton.Root>
  );
}
