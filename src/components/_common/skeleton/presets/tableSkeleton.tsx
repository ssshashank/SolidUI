import { For } from "solid-js";
import { Skeleton } from "../skeleton";

export type TableSkeletonProps = {
  rows?: number;
  columns?: number;
  selectable?: boolean;
  showTabs?: boolean;
  showPagination?: boolean;
  class?: string;
};

function TableNameCell() {
  return (
    <div class="flex items-start gap-2">
      <Skeleton.Circle size="h-9 w-9" />
      <div class="min-w-0 flex-1 space-y-2">
        <Skeleton.Text width="3/4" lineClass="h-3.5" />
        <Skeleton.Text width="1/2" lineClass="h-2.5" />
      </div>
    </div>
  );
}

function TableDataCell(props: { index: number }) {
  return (
    <div class="flex items-center justify-start">
      {props.index % 3 === 0 ? (
        <TableNameCell />
      ) : props.index % 3 === 1 ? (
        <div class="w-full space-y-1.5">
          <Skeleton.Text width="3/4" lineClass="h-3" />
          <Skeleton.Text width="1/2" lineClass="h-2.5" />
        </div>
      ) : (
        <Skeleton.Pill width="w-20" />
      )}
    </div>
  );
}

export function TableSkeleton(props: TableSkeletonProps) {
  const rows = () => props.rows ?? 4;
  const columns = () => props.columns ?? 4;

  return (
    <Skeleton.Root class={props.class ?? "w-full"}>
      {props.showTabs ? (
        <div class="mb-2 mt-2 w-fit rounded-md border border-border p-1">
          <div class="inline-flex flex-row items-center gap-2">
            <For each={["ALL", "ACTIVE", "PAUSED"]}>
              {(tab) => (
                <div class="skeleton-shimmer h-7 w-16 rounded px-3" aria-hidden="true">
                  <span class="sr-only">{tab}</span>
                </div>
              )}
            </For>
          </div>
        </div>
      ) : null}
      <div class="overflow-hidden rounded-lg border border-border bg-bg-surface">
        <table class="w-full">
          <thead class="bg-bg-surface-2">
            <tr>
              {props.selectable ? (
                <th class="w-[50px] p-3 text-start">
                  <Skeleton.Box class="h-4 w-4" />
                </th>
              ) : null}
              <For each={Array.from({ length: columns() })}>
                {() => (
                  <th class="p-3 text-start">
                    <Skeleton.Text width="2/3" lineClass="h-3" />
                  </th>
                )}
              </For>
            </tr>
          </thead>
          <tbody>
            <For each={Array.from({ length: rows() })}>
              {(_, rowIndex) => (
                <tr class="border-t border-border-subtle">
                  {props.selectable ? (
                    <td class="p-3">
                      <Skeleton.Box class="h-4 w-4" />
                    </td>
                  ) : null}
                  <For each={Array.from({ length: columns() })}>
                    {(_, colIndex) => (
                      <td class="p-3">
                        <TableDataCell index={colIndex() + rowIndex()} />
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        {props.showPagination !== false ? (
          <div class="flex items-center justify-between border-t border-border-subtle px-4 py-3">
            <Skeleton.Text width="1/4" lineClass="h-3" />
            <div class="flex gap-2">
              <Skeleton.Box class="h-7 w-7" />
              <Skeleton.Box class="h-7 w-7" />
              <Skeleton.Box class="h-7 w-7" />
            </div>
          </div>
        ) : null}
      </div>
    </Skeleton.Root>
  );
}
