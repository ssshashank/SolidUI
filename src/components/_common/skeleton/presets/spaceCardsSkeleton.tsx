import { For } from "solid-js";
import { Skeleton } from "../skeleton";

export type SpaceCardsSkeletonProps = {
  count?: number;
  class?: string;
};

function SpaceCardSkeleton() {
  return (
    <div class="flex h-[132px] w-[260px] min-w-[260px] shrink-0 flex-col rounded-md border border-border bg-bg-surface p-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0 flex-1 space-y-2">
          <Skeleton.Text width="1/4" lineClass="h-2.5" />
          <Skeleton.Text width="3/4" lineClass="h-4" />
        </div>
      </div>
      <div class="mt-2 space-y-1.5">
        <Skeleton.Text width="full" lineClass="h-2.5" />
        <Skeleton.Text width="2/3" lineClass="h-2.5" />
      </div>
      <div class="mt-auto flex justify-end pt-2">
        <Skeleton.Box class="h-7 w-24" />
      </div>
    </div>
  );
}

export function SpaceCardsSkeleton(props: SpaceCardsSkeletonProps) {
  const count = () => props.count ?? 3;

  return (
    <Skeleton.Root class={props.class ?? "w-full min-w-0"}>
      <div class="flex gap-3 overflow-hidden">
        <For each={Array.from({ length: count() })}>{() => <SpaceCardSkeleton />}</For>
      </div>
    </Skeleton.Root>
  );
}
