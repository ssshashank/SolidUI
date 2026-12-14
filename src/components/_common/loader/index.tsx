import { createUniqueId, Show } from "solid-js";
import { _CN } from "../../../utils/cn";

export interface SolidLoaderProps {
  size?: number;
  label?: string;
  fullHeight?: boolean;
  class?: string;
}

export type BeaconLoaderProps = SolidLoaderProps;

const SOLID_S_PATH =
  "M 31 16.5 C 31 13.8 28 12.5 24 12.5 C 19.5 12.5 16.5 14.6 16.5 17.8 C 16.5 21.2 19.8 22.6 24 23.6 C 28.4 24.7 31.5 26.2 31.5 30 C 31.5 33.4 28.3 35.5 23.8 35.5 C 19.5 35.5 16.5 33.9 16.5 31.2";

export function SolidLoader(props: SolidLoaderProps) {
  const gradId = `solid-loader-${createUniqueId()}`;
  const size = () => props.size ?? 36;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={props.label ?? "Loading"}
      class={_CN(
        "flex flex-col items-center justify-center gap-2 select-none",
        props.fullHeight ? "h-full min-h-[140px] w-full" : "py-3",
        props.class
      )}>
      <svg
        width={size()}
        height={size()}
        viewBox="0 0 48 48"
        fill="none"
        class="text-text-primary"
        aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="16" y1="12" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="currentColor" stop-opacity="1" />
            <stop offset="65%" stop-color="currentColor" stop-opacity="0.85" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.65" />
          </linearGradient>
        </defs>

        {/* Subtle rounded frame */}
        <rect
          x="7"
          y="7"
          width="34"
          height="34"
          rx="9"
          stroke="currentColor"
          stroke-opacity="0.1"
          stroke-width="1.5"
        />

        {/* Faint incomplete S guide */}
        <path
          d={SOLID_S_PATH}
          stroke="currentColor"
          stroke-opacity="0.16"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Minimal animated stroke that completes the S */}
        <path
          d={SOLID_S_PATH}
          pathLength="100"
          stroke={`url(#${gradId})`}
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="solid-s-stroke"
        />
      </svg>

      <Show when={props.label}>
        <span class="text-[11px] text-text-tertiary tracking-wide">
          {props.label}
        </span>
      </Show>
    </div>
  );
}

export const BeaconLoader = SolidLoader;
export default SolidLoader;
