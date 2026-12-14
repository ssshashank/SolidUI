import type { RouteProps } from "@solidjs/router";
import { createMemo, Show } from "solid-js";
import { NotFoundState } from "../../components/_common/emptyState";
import { findRealtimeBySlug } from "../../inspector/realtimeCatalog";
import { RealtimeDetail } from "../../inspector/RealtimeLab";

export default function RealtimeDetailPage(props: RouteProps<"/realtime/:slug">) {
  const slug = () => props.params.slug ?? "";
  const entry = createMemo(() => findRealtimeBySlug(slug()));

  return (
    <Show
      when={entry()}
      fallback={
        <div class="p-6">
          <NotFoundState
            title="Realtime Primitive Not Found"
            message={`No realtime primitive found for "${slug()}".`}
            actionLabel="All Realtime Primitives"
            actionTo="/realtime"
          />
        </div>
      }
    >
      {(item) => <RealtimeDetail entry={item()} />}
    </Show>
  );
}
