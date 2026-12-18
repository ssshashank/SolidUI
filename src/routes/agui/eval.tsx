import { For } from "solid-js";
import { Title } from "@solidjs/meta";
import { AguiNav } from "../../agui/AguiNav";

// Numbers from agui/eval (17 December 2026). Static: re-read eval/README.md in the AGUI repo for the current ones.
const ARMS = [
  ["base: nothing about lists or fetch", "5-6/9 (haiku), 9/9 (sonnet)", "8/9, 9/9", "4-6/9", "0", "0"],
  ["terse: a short reference", "8-9/9, 9/9", "9/9", "9/9", "5", "3"],
  ["skill: SKILL.md with JavaScript analogies", "9/9 in all 3 runs", "9/9", "9/9", "5", "3"],
];
const HEAD = ["Prompt the model got", "Valid first try", "Valid after fix loop", "Behaviour", "Real each (of 7)", "Real resources (of 3)"];

const STRETCH = [
  ["haiku, 20 stretch tasks, spec 1.0", "14/20", "20/20"],
  ["haiku, spec 1.1, 4 runs", "20, 17, 19, 19 /20", "20/20 every run"],
  ["sonnet, spec 1.1", "19/20", "20/20"],
  ["haiku + sonnet, solidui registry", "16-20/20", "20/20"],
];

const FINDINGS = [
  "Telling the model anything about lists is what matters. With nothing, no output used each or resources: models faked lists with fixed slots (t1..t5) and the short scenarios still passed. So the eval now counts structure, and list scenarios add 6 items.",
  "The JavaScript-analogy skill did not measurably beat the short reference on these 9 tasks.",
  "The eval found three real problems: a resource could fill only one state (now resources.fields), scenarios could not tell a fake list from a real one, and compact one-line examples made the small model lose track of brackets.",
];

export default function AguiEval() {
  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <Title>AGUI agent eval — solidUI</Title>
      <AguiNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">Can agents write AGUI?</h1>
        <p class="text-sm text-text-secondary">
          The product goal is that AI agents build UI easily. The eval gives a model a task, runs the compiler, feeds errors back (up to 2 fix
          rounds), then clicks through the result in headless Chrome on the Rust runtime.
        </p>
      </header>

      <section class="flex flex-col gap-2">
        <h2 class="text-base font-semibold text-text-primary">Lists and data: does telling the model help?</h2>
        <div class="overflow-x-auto rounded-lg border border-border">
          <table class="w-full text-left text-xs">
            <thead class="bg-bg-surface-2 text-text-secondary">
              <tr><For each={HEAD}>{(h) => <th class="px-3 py-2">{h}</th>}</For></tr>
            </thead>
            <tbody>
              <For each={ARMS}>
                {(row) => <tr class="border-t border-border-subtle"><For each={row}>{(c) => <td class="px-3 py-2">{c}</td>}</For></tr>}
              </For>
            </tbody>
          </table>
        </div>
        <ul class="flex list-disc flex-col gap-1.5 pl-5 text-sm text-text-secondary">
          <For each={FINDINGS}>{(f) => <li>{f}</li>}</For>
        </ul>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="text-base font-semibold text-text-primary">Earlier runs: 20 stretch tasks</h2>
        <div class="overflow-x-auto rounded-lg border border-border">
          <table class="w-full text-left text-xs">
            <thead class="bg-bg-surface-2 text-text-secondary"><tr><th class="px-3 py-2">Run</th><th class="px-3 py-2">Valid first try</th><th class="px-3 py-2">After fix loop</th></tr></thead>
            <tbody>
              <For each={STRETCH}>
                {(row) => <tr class="border-t border-border-subtle"><For each={row}>{(c) => <td class="px-3 py-2">{c}</td>}</For></tr>}
              </For>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-lg border border-border bg-bg-surface p-4">
        <h2 class="text-sm font-semibold text-text-primary">Read these numbers with care</h2>
        <p class="mt-1 text-xs text-text-secondary">
          9 tasks, 1 to 2 runs per cell, Claude models only. The skill, the tasks and the behaviour scenarios were written by the same author, and the
          scenarios were corrected after reading outputs. "Valid" means the compiler accepts it; "behaviour" means a scripted click-through passes.
          Treat them as evidence that the loop works, not as a benchmark.
        </p>
      </section>
    </main>
  );
}
