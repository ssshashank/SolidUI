import { Show } from "solid-js";
import { _CN } from "../../../utils/cn";

export type ProgressVariant = "primary" | "success" | "warning" | "danger" | "info";
export type ProgressSize = "xs" | "sm" | "md" | "lg";

export interface ProgressProps {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  variant?: ProgressVariant;
  size?: ProgressSize;
  label?: string;
  showValue?: boolean;
  formatValue?: (value: number, max: number) => string;
  striped?: boolean;
  class?: string;
  trackClass?: string;
  fillClass?: string;
  "aria-label"?: string;
}

const SIZE_CLASSES: Record<ProgressSize, string> = {
  xs: "h-1",
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-3.5",
};

const VARIANT_CLASSES: Record<ProgressVariant, string> = {
  primary: "bg-primary-600",
  success: "bg-success-500",
  warning: "bg-warning-500",
  danger: "bg-danger-500",
  info: "bg-info-500",
};

export function Progress(props: ProgressProps) {
  const max = () => (props.max && props.max > 0 ? props.max : 100);
  const clamped = () => Math.min(max(), Math.max(0, props.value ?? 0));
  const percent = () => Math.round((clamped() / max()) * 100);

  const formattedValue = () => {
    if (props.indeterminate) return "Loading...";
    if (props.formatValue) return props.formatValue(clamped(), max());
    return `${percent()}%`;
  };

  return (
    <div class={_CN("flex w-full flex-col gap-1.5", props.class)}>
      <Show when={props.label || props.showValue}>
        <div class="flex items-center justify-between gap-2 text-xs">
          <Show when={props.label} fallback={<span />}>
            <span class="font-medium text-text-primary truncate">{props.label}</span>
          </Show>
          <Show when={props.showValue}>
            <span class="font-mono text-[11px] tabular-nums text-text-secondary shrink-0">
              {formattedValue()}
            </span>
          </Show>
        </div>
      </Show>

      <div
        role="progressbar"
        aria-label={props["aria-label"] ?? props.label ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={max()}
        aria-valuenow={props.indeterminate ? undefined : clamped()}
        class={_CN(
          "relative w-full overflow-hidden rounded-full bg-bg-surface-2 border border-border-subtle",
          SIZE_CLASSES[props.size ?? "md"],
          props.trackClass
        )}
      >
        <div
          style={props.indeterminate ? undefined : { width: `${percent()}%` }}
          class={_CN(
            "h-full rounded-full transition-[width,background-color] duration-[320ms] ease-[var(--ease-out)]",
            VARIANT_CLASSES[props.variant ?? "primary"],
            props.indeterminate ? "progress-indeterminate w-2/5" : "",
            props.striped ? "progress-striped" : "",
            props.fillClass
          )}
        />
      </div>
    </div>
  );
}

export default Progress;
