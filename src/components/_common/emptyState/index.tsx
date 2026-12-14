import { omit, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { Button } from "../button";

export type EmptyStateProps = {
  title: string;
  description?: string;
  class?: string;
  children?: JSX.Element;
};

/**
 * General-purpose titled empty state card with optional description and actions.
 */
export function EmptyState(props: EmptyStateProps) {
  const rest = omit(props, "title", "description", "class", "children");

  return (
    <div
      class={_CN(
        "flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-bg-surface/60 px-6 py-8 text-center",
        props.class
      )}
      {...rest}
    >
      <p class="text-sm font-semibold text-text-primary">{props.title}</p>
      <Show when={props.description}>
        <p class="max-w-sm text-xs leading-relaxed text-text-secondary">{props.description}</p>
      </Show>
      {props.children}
    </div>
  );
}

export function DetailEmptyState(props: {
  icon: JSX.Element;
  message: string;
}) {
  return (
    <div class="w-full h-full flex flex-col items-center justify-center text-text-tertiary gap-3 select-none">
      {props.icon}
      <span class="text-sm">{props.message}</span>
    </div>
  );
}

// Reusable 404 / missing-resource view with an optional back navigation button.
export function NotFoundState(props: {
  icon?: JSX.Element;
  title?: string;
  message?: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  const navigate = useNavigate();

  return (
    <div class="w-full h-full flex flex-col items-center justify-center text-text-secondary gap-3 p-6 text-center select-none">
      <Show when={props.icon}>
        {props.icon}
      </Show>
      <span class="text-xs font-mono uppercase tracking-widest text-text-tertiary">404</span>
      <h2 class="text-lg font-medium text-text-primary">{props.title ?? "Page Not Found"}</h2>
      <p class="text-sm text-text-secondary max-w-md">
        {props.message ?? "The requested resource does not exist or may have been removed."}
      </p>
      <Show when={props.actionTo}>
        <Button
          variant="secondary"
          size="sm"
          class="mt-2"
          onClick={() => navigate(props.actionTo!, { replace: true })}>
          {props.actionLabel ?? "Go Back"}
        </Button>
      </Show>
    </div>
  );
}
