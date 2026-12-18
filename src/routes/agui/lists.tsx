import { createSignal, For, Show } from "solid-js";
import { Title } from "@solidjs/meta";
import { CodeBlock } from "../../inspector/CodeBlock";
import { AguiNav } from "../../agui/AguiNav";
import { WasmAgui, type Mocks } from "../../agui/WasmAgui";
import { createNear } from "../../agui/LazyMount";
import lists from "../../agui/lists.json";

interface Demo {
  name: string;
  about: string;
  code: string;
  artifact: unknown;
}
const demos = lists.items as Demo[];
const mocks = lists.mocks as Mocks;

function DemoCard(props: { demo: Demo }) {
  const [tab, setTab] = createSignal<"preview" | "code">("preview");
  const [codeSeen, setCodeSeen] = createSignal(false);
  const [nearRef, near] = createNear();
  const open = (t: "preview" | "code") => {
    if (t === "code") setCodeSeen(true);
    setTab(t);
  };
  const tabClass = (t: "preview" | "code") =>
    `cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium ${tab() === t ? "bg-bg-surface-2 text-text-primary" : "text-text-secondary hover:text-text-primary"}`;
  return (
    <section class="rounded-lg border border-border bg-bg-surface">
      <header class="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
        <div class="min-w-0">
          <h3 class="text-sm font-semibold text-text-primary">{props.demo.name}</h3>
          <p class="text-xs text-text-secondary">{props.demo.about}</p>
        </div>
        <div class="flex shrink-0 gap-1" role="group" aria-label={`${props.demo.name} view`}>
          <button type="button" class={tabClass("preview")} aria-pressed={tab() === "preview" ? "true" : "false"} onClick={() => open("preview")}>Preview</button>
          <button type="button" class={tabClass("code")} aria-pressed={tab() === "code" ? "true" : "false"} onClick={() => open("code")}>Code</button>
        </div>
      </header>
      <div class={["p-4", tab() !== "preview" && "hidden"]}>
        <div ref={nearRef} style={near() ? undefined : { "min-height": "8rem" }}>
          <Show when={near()}>
            <WasmAgui artifact={props.demo.artifact} mocks={mocks} />
          </Show>
        </div>
      </div>
      <div class={["p-3", tab() !== "code" && "hidden"]}>
        <Show when={codeSeen()}>
          <CodeBlock code={props.demo.code} title={`${props.demo.name}.json`} language="json" maxHeight="420px" />
        </Show>
      </div>
    </section>
  );
}

const COMPARE = [
  ["const [todos, setTodos] = useState([...])", `"todos": { "type": "array", "items": { "fields": {...} }, "initial": [...] }`],
  ["todos.map((todo, i) => <Row/>)", `{ "kind": "each", "of": { "bind": "state.todos" }, "as": "todo", "children": [...] }`],
  ["setTodos([...todos, item])", `{ "action": "list.append", "target": "todos", "value": {...} }`],
  ["setTodos(todos.filter((_, j) => j !== i))", `{ "action": "list.remove", "target": "todos", "index": { "bind": "index" } }`],
  ["useEffect(() => { fetch(url)... }, [])", `"resources": { "w": { "url": "https://...", "into": "city", "path": "data.city" } }`],
];

export default function AguiLists() {
  return (
    <main class="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <Title>AGUI lists and data — solidUI</Title>
      <AguiNav />
      <header class="flex flex-col gap-2">
        <h1 class="text-xl font-semibold text-text-primary">Lists and data</h1>
        <p class="text-sm text-text-secondary">
          Arrays, <code class="font-mono">each</code>, list actions and <code class="font-mono">resources</code> (specs 1.3 to 1.5). The Rust runtime (compiled to wasm) keeps the state and
          decides what changes; the components are the solidUI Solid kit. The data demos use a fake <code class="font-mono">fetch</code> that answers after a short delay, so
          they work offline.
        </p>
      </header>
      <section class="flex flex-col gap-2" aria-label="JavaScript comparison">
        <h2 class="text-base font-semibold text-text-primary">If you know JavaScript</h2>
        <div class="overflow-x-auto rounded-lg border border-border">
          <table class="w-full text-left text-xs">
            <thead class="bg-bg-surface-2 text-text-secondary"><tr><th class="px-3 py-2">JavaScript</th><th class="px-3 py-2">AGUI</th></tr></thead>
            <tbody>
              <For each={COMPARE}>
                {([js, agui]) => (
                  <tr class="border-t border-border-subtle align-top"><td class="px-3 py-2 font-mono">{js}</td><td class="px-3 py-2 font-mono">{agui}</td></tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
        <p class="text-xs text-text-tertiary">The agent skill teaches this table, and where the picture breaks, to AI agents: see the Agent skill tab.</p>
      </section>
      <For each={demos}>{(d) => <DemoCard demo={d} />}</For>
    </main>
  );
}
