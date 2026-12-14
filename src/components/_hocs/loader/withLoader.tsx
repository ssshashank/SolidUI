import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Spinner } from "../../_common/spinner";

export interface WithLoaderProps {
  showLoader?: boolean;
  children: JSX.Element;
}

/**
 * Conditional loader wrapper displaying a centered theme-colored spinner while loading.
 */
export function WithLoader(props: WithLoaderProps) {
  return (
    <div class={["flex w-full items-center", props.showLoader ? "justify-center py-6" : "justify-start"]}>
      <Show when={!props.showLoader} fallback={<Spinner size={24} class="text-primary-500" />}>
        {props.children}
      </Show>
    </div>
  );
}
