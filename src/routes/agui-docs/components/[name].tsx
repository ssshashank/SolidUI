import { Title } from "@solidjs/meta";
import type { RouteProps } from "@solidjs/router";
import { For, Show } from "solid-js";
import { DocsLayout } from "../../../agui-docs/DocsLayout";
import { LiveExample } from "../../../agui-docs/LiveExample";
import { findComponent } from "../../../agui-docs/registry";

const show = (v: unknown) => (v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v));

export default function ComponentDocPage(props: RouteProps<"/agui-docs/components/:name">) {
  return (
    <DocsLayout>
      <Show
        when={findComponent(props.params.name ?? "")}
        keyed
        fallback={
          <div class="flex flex-col gap-3">
            <h1 class="text-2xl font-semibold text-text-primary">Component not found</h1>
            <p class="text-text-secondary">There is no component called <code class="font-mono">{props.params.name}</code>. <a class="underline" href="/agui-docs/components">See all components</a>.</p>
          </div>
        }
      >
        {(c) => (
          <article class="flex flex-col gap-6">
            <Title>{`${c.name} | AGUI components`}</Title>
            <header class="flex flex-col gap-2">
              <p class="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">{c.group}</p>
              <h1 class="font-mono text-3xl font-semibold tracking-tight text-text-primary">{c.name}</h1>
              <p class="text-base leading-7 text-text-secondary">{c.semantics}</p>
            </header>

            <section class="flex flex-col gap-2">
              <h2 class="text-lg font-semibold text-text-primary">Try it</h2>
              <p class="text-sm text-text-secondary">This is the AGUI JSON an agent writes for {c.name}. Edit it: the compiler checks every keystroke.</p>
              <LiveExample code={c.code} title={c.name} />
            </section>

            <section class="flex flex-col gap-2">
              <h2 class="text-lg font-semibold text-text-primary">Props</h2>
              <Show when={Object.keys(c.props).length} fallback={<p class="text-sm text-text-secondary">{c.name} has no props.</p>}>
                <div class="overflow-x-auto rounded-lg border border-border">
                  <table class="w-full border-collapse text-left text-sm">
                    <thead class="bg-bg-surface-2 text-xs uppercase tracking-wide text-text-tertiary">
                      <tr><th class="px-3 py-2 font-medium">Prop</th><th class="px-3 py-2 font-medium">Type</th><th class="px-3 py-2 font-medium">Default</th><th class="px-3 py-2 font-medium">What it does</th></tr>
                    </thead>
                    <tbody>
                      <For each={Object.entries(c.props)}>
                        {([name, p]) => (
                          <tr class="border-t border-border-subtle align-top">
                            <td class="px-3 py-2 font-mono text-xs text-text-primary">{name}{p.required ? <span class="text-danger-subtle-text" title="required"> *</span> : ""}</td>
                            <td class="px-3 py-2 font-mono text-xs text-text-secondary">{p.enum ? p.enum.map((e) => JSON.stringify(e)).join(" | ") : p.type}</td>
                            <td class="px-3 py-2 font-mono text-xs text-text-secondary">{show(p.default)}</td>
                            <td class="px-3 py-2 text-xs text-text-secondary">{p.description}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>
                <p class="text-xs text-text-tertiary">* required. A prop can also be a binding to state, <code class="font-mono">{"{ \"bind\": \"state.name\" }"}</code>, or an expression.</p>
              </Show>
            </section>

            <section class="flex flex-col gap-2">
              <h2 class="text-lg font-semibold text-text-primary">Events</h2>
              <Show when={Object.keys(c.events).length} fallback={<p class="text-sm text-text-secondary">{c.name} sends no events.</p>}>
                <ul class="flex flex-col gap-2">
                  <For each={Object.entries(c.events)}>
                    {([name, e]) => (
                      <li class="rounded-lg border border-border bg-bg-surface p-3 text-sm">
                        <span class="font-mono font-semibold text-text-primary">{name}</span>
                        <span class="text-text-secondary"> {e.description ?? ""}</span>
                        <Show when={Object.keys(e.payload ?? {}).length}>
                          <p class="mt-1 text-xs text-text-secondary">Carries: <span class="font-mono">{Object.keys(e.payload ?? {}).map((k) => `event.${k}`).join(", ")}</span> (read it with <code class="font-mono">{"{ \"bind\": \"event.<field>\" }"}</code>)</p>
                        </Show>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </section>

            <section class="flex flex-col gap-1">
              <h2 class="text-lg font-semibold text-text-primary">Children</h2>
              <p class="text-sm text-text-secondary">{c.children === "none" ? `${c.name} cannot contain other components.` : `${c.name} can contain: ${c.children}.`}</p>
            </section>
          </article>
        )}
      </Show>
    </DocsLayout>
  );
}
