import { For, Show } from "solid-js";
import { Skeleton } from "../skeleton";

export type SpaceDetailHeaderSkeletonProps = {
  showStats?: boolean;
  class?: string;
};

export function SpaceDetailHeaderSkeleton(props: SpaceDetailHeaderSkeletonProps) {
  return (
    <Skeleton.Root
      class={props.class ?? "min-h-0 shrink-0 rounded-lg border border-border bg-bg-surface p-3"}
    >
      <div class="flex items-center justify-between gap-2">
        <Skeleton.Pill width="w-16" />
        <div class="flex gap-1">
          <Skeleton.Box class="h-8 w-8" />
          <Skeleton.Box class="h-8 w-8" />
        </div>
      </div>
      <div class="mt-3 space-y-2">
        <Skeleton.Text width="1/3" lineClass="h-6" />
        <Skeleton.Text lines={2} width="2/3" lineClass="h-3" />
      </div>
      <Show when={props.showStats}>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <For each={Array.from({ length: 4 })}>
            {() => (
              <div class="rounded-md border border-border-subtle p-3">
                <Skeleton.Text width="3/4" lineClass="h-2.5" />
                <div class="mt-2 flex items-baseline gap-2">
                  <Skeleton.Text width="1/4" lineClass="h-6" />
                  <Skeleton.Text width="1/2" lineClass="h-3" />
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </Skeleton.Root>
  );
}
