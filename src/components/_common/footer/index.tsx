import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";

export interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface FooterProps {
  brand?: JSX.Element;
  tagline?: string;
  columns: FooterColumn[];
  statusLabel?: string;
  bottomLeft?: JSX.Element | string;
  bottomRight?: JSX.Element;
  style?: string;
}

/**
 * Modern multi-column application/marketing footer with brand slot, status pill, and bottom bar.
 */
export function Footer(props: FooterProps) {
  return (
    <footer
      class={_CN(
        "rounded-xl border border-border bg-bg-surface text-xs text-text-secondary",
        props.style
      )}
    >
      <div class="grid gap-8 p-6 sm:p-8 md:grid-cols-[1.5fr_repeat(3,minmax(0,1fr))]">
        <div class="space-y-3">
          <Show when={props.brand}>
            <div class="flex items-center gap-2 text-sm font-semibold text-text-primary">
              {props.brand}
            </div>
          </Show>
          <Show when={props.tagline}>
            <p class="max-w-xs text-xs leading-relaxed text-text-tertiary">
              {props.tagline}
            </p>
          </Show>
          <Show when={props.statusLabel}>
            <div class="inline-flex items-center gap-2 rounded-full border border-success-subtle-border bg-success-subtle-bg px-2.5 py-1 font-mono text-[10px] font-medium text-success-subtle-text">
              <span class="h-1.5 w-1.5 rounded-full bg-success-500" />
              <span>{props.statusLabel}</span>
            </div>
          </Show>
        </div>

        <For each={props.columns}>
          {(col) => (
            <div class="space-y-2.5">
              <h3 class="text-[11px] font-semibold uppercase tracking-wider text-text-primary">
                {col.title}
              </h3>
              <ul class="space-y-1.5">
                <For each={col.links}>
                  {(link) => (
                    <li>
                      <a
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        class="text-xs text-text-tertiary no-underline transition-colors hover:text-text-primary hover:no-underline"
                      >
                        {link.label}
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </div>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-6 py-4 text-[11px] text-text-tertiary sm:px-8">
        <div>{props.bottomLeft ?? `© ${new Date().getFullYear()} solidUI. Built with Solid 2.0.`}</div>
        <Show when={props.bottomRight}>
          <div class="flex items-center gap-3">{props.bottomRight}</div>
        </Show>
      </div>
    </footer>
  );
}
