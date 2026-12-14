import { createUniqueId } from "solid-js";
import type { IconProps } from "../../types";

export function SolidUILogo(props: IconProps) {
  const gradId = `solidui-logo-${createUniqueId()}`;
  const size = () => props.size ?? 28;

  return (
    <svg
      width={size()}
      height={size()}
      viewBox="0 0 32 32"
      fill="none"
      class={props.class}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="var(--color-primary-500, #d97e24)" />
          <stop offset="100%" stop-color="var(--color-primary-700, #9f4c14)" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="7.5" fill={`url(#${gradId})`} />
      <rect x="2" y="2" width="28" height="28" rx="7" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
      <path
        d="M 21.5 11 C 21.5 8.8 19.2 7.5 16 7.5 C 12.6 7.5 10.5 9.2 10.5 11.7 C 10.5 14.3 13 15.4 16 16.2 C 19.2 17 21.7 18.2 21.7 21 C 21.7 23.6 19.3 25 15.8 25 C 12.5 25 10.3 23.7 10.3 21.5"
        stroke="#fcfaf5"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle cx="22.5" cy="9.5" r="1.4" fill="#fcfaf5" fill-opacity="0.85" />
    </svg>
  );
}

export default SolidUILogo;
