import { createMemo, For } from "solid-js";
import { _CN } from "../../../utils/cn";

export interface SidebarPanelSkeletonProps {
  rows?: number;
  class?: string;
}

export function SidebarPanelSkeleton(props: SidebarPanelSkeletonProps) {
  const rowIndexes = createMemo(() =>
    Array.from({ length: props.rows ?? 6 }, (_, i) => i)
  );

  return (
    <ul
      role="status"
      aria-live="polite"
      aria-label="Loading list"
      class={_CN("mt-2 rounded-md border border-border-subtle bg-bg-surface-2 animate-pulse", props.class)}>
      <For each={rowIndexes()}>
        {(idx) => (
          <li
            class={[
              "p-1",
              { "border-b border-border-subtle": idx < rowIndexes().length - 1 },
            ]}>
            <div class="p-2 rounded-md flex items-center justify-between gap-2">
              <div class="flex items-center gap-3 min-w-0 flex-1">
                <div class="h-8 w-8 rounded bg-bg-surface-3 shrink-0" />
                <div class="min-w-0 flex-1 flex flex-col gap-1.5">
                  <div
                    class={[
                      "h-3.5 rounded bg-bg-surface-3",
                      idx % 2 === 0 ? "w-32" : "w-24",
                    ]}
                  />
                  <div
                    class={[
                      "h-2.5 rounded bg-bg-surface-3/70",
                      idx % 2 === 0 ? "w-20" : "w-28",
                    ]}
                  />
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0 ml-2">
                <div class="h-4 w-4 rounded bg-bg-surface-3/80" />
                <div class="h-4 w-4 rounded bg-bg-surface-3/80" />
                <div class="h-2 w-2 rounded-full bg-bg-surface-3 ml-0.5" />
              </div>
            </div>
          </li>
        )}
      </For>
    </ul>
  );
}

export default SidebarPanelSkeleton;
export { Skeleton } from "./skeleton";
export type { SkeletonTextWidth } from "./skeleton";
export {
  DashboardSkeleton,
  JobDetailPanelSkeleton,
  ModuleContentSkeleton,
  PipelineCardsSkeleton,
  ProfileSettingsSkeleton,
  SidebarSkeleton,
  SpaceCardsSkeleton,
  SpaceDetailHeaderSkeleton,
  TableSkeleton,
} from "./presets";
export type {
  DashboardSkeletonProps,
  JobDetailPanelSkeletonProps,
  ModuleContentSkeletonProps,
  PipelineCardsSkeletonProps,
  ProfileSettingsSkeletonProps,
  SidebarSkeletonProps,
  SpaceCardsSkeletonProps,
  SpaceDetailHeaderSkeletonProps,
  TableSkeletonProps,
} from "./presets";
