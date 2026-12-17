import { For } from "solid-js";
import { useLocation } from "@solidjs/router";

const TABS = [
  { href: "/luna-docs", label: "Documentation" },
  { href: "/luna", label: "Overview" },
  { href: "/luna/studio", label: "Studio" },
  { href: "/luna/playground", label: "Playground" },
  { href: "/luna/components", label: "Components" },
  { href: "/luna/lists", label: "Lists & data" },
  { href: "/luna/skill", label: "Agent skill" },
  { href: "/luna/eval", label: "Agent eval" },
] as const;

/** Tabs shared by every /luna page. */
export function LunaNav() {
  const location = useLocation();
  const active = (href: string) => location.pathname.replace(/\/$/, "") === href;
  return (
    <nav class="flex flex-wrap gap-1 border-b border-border-subtle pb-2" aria-label="Luna sections">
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
