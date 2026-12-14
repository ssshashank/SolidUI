import { For, Show } from "solid-js";
import { Skeleton } from "../skeleton";

export type ProfileSettingsSkeletonProps = {
  fieldCount?: number;
  showLogoUpload?: boolean;
  class?: string;
};

function FormFieldSkeleton() {
  return (
    <div class="mb-4 w-full space-y-2">
      <Skeleton.Text width="1/4" lineClass="h-3" />
      <Skeleton.Box class="h-9 w-full" />
    </div>
  );
}

export function ProfileSettingsSkeleton(props: ProfileSettingsSkeletonProps) {
  const fieldCount = () => props.fieldCount ?? 2;

  return (
    <Skeleton.Root
      class={props.class ?? "flex h-full w-full flex-col rounded-lg border border-border bg-bg-surface p-5"}
    >
      <div class="mb-2">
        <Skeleton.Text width="1/3" lineClass="h-5" />
        <div class="mt-2">
          <Skeleton.Text width="1/2" lineClass="h-3" />
        </div>
      </div>
      <div class="grid flex-1 grid-cols-1 gap-6 py-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <div class="space-y-2">
          <Skeleton.Text width="1/2" lineClass="h-4" />
          <Skeleton.Text lines={2} width="full" lineClass="h-3" />
        </div>
        <div class="max-w-2xl space-y-2">
          <For each={Array.from({ length: fieldCount() })}>{() => <FormFieldSkeleton />}</For>
          <Show when={props.showLogoUpload}>
            <div class="mb-4 w-full space-y-2">
              <Skeleton.Text width="1/3" lineClass="h-3" />
              <div class="relative h-32 w-full rounded border border-dashed border-border bg-bg-surface-2/50">
                <div class="absolute left-2 top-2">
                  <Skeleton.Box class="h-16 w-16" />
                </div>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </Skeleton.Root>
  );
}
