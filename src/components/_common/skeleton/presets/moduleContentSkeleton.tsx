import { Skeleton } from "../skeleton";

export type ModuleContentSkeletonProps = {
  class?: string;
};

export function ModuleContentSkeleton(props: ModuleContentSkeletonProps) {
  return (
    <Skeleton.Root
      class={props.class ?? "flex h-full min-h-[200px] w-full flex-col gap-5 p-4"}
      aria-label="Loading module"
    >
      <div class="w-full max-w-3xl space-y-4">
        <Skeleton.Text width="1/3" lineClass="h-5" />
        <Skeleton.Text width="2/3" lineClass="h-3" />
        <div class="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
          <Skeleton.Box class="h-24 w-full" />
          <Skeleton.Box class="h-24 w-full" />
          <Skeleton.Box class="h-24 w-full" />
        </div>
      </div>
    </Skeleton.Root>
  );
}
