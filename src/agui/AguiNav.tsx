import { For } from "solid-js";
import { useLocation } from "@solidjs/router";

const TABS = [
  { href: "/agui", label: "Overview" },
  { href: "/agui/setup", label: "Setup" },
  { href: "/agui/components", label: "Components" },
] as const;

/** Tabs shared by every /agui page. */
export function AguiNav() {
  const location = useLocation();
  const active = (href: string) => location.pathname.replace(/\/$/, "") === href;
  return (
    <nav class="flex flex-wrap gap-1 border-b border-border-subtle pb-2" aria-label="AGUI sections">
      <For each={TABS}>
        {(t) => (
          <a
            href={t.href}
            aria-current={active(t.href) ? "page" : undefined}
            class={[
              "rounded-md px-2.5 py-1 text-xs font-medium no-underline hover:no-underline",
              active(t.href) ? "bg-bg-surface-2 text-text-primary" : "text-text-secondary hover:text-text-primary",
            ]}
          >
            {t.label}
          </a>
        )}
      </For>
    </nav>
  );
}
