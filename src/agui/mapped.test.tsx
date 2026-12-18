import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import manifest from "../../public/agui/manifest.json";
import { HAND_WRITTEN as AGUI_COMPONENTS, type Ctx } from "./components";
import { buildMappedKit } from "./mapped";

// The mapping entries a manifest would carry to make these components generic (import, export, props, events, fixed library props).
const MAP = {
  Button: { import: "components/_common/button", export: "Button", props: { label: "$children", variant: "variant", size: "size", disabled: "disabled", loading: "loading" }, events: { press: "onClick" } },
  Spinner: { import: "components/_common/spinner", export: "Spinner", props: { size: "size" } },
  Skeleton: { import: "components/_common/skeleton", export: "Skeleton.Text", props: { lines: "lines" } },
  EmptyState: { import: "components/_common/emptyState", export: "EmptyState", props: { title: "title", message: "description" } },
  Copyable: { import: "components/_common/copyable", export: "Copyable", props: { value: "value", display: "display" }, fixed: { showOnHover: false, iconPosition: "end" } },
};
const withMap = { ...manifest, implementations: { "web/solid": { components: { ...manifest.implementations["web/solid"].components, ...MAP } } } } as never;
const { kit, skipped } = buildMappedKit(withMap);

const draw = (impl: (c: Ctx) => unknown, init: Record<string, unknown>) => {
  const [props, setProps] = createSignal(init);
  const emit = vi.fn();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(() => impl({ p: (n: string) => props()[n], emit, children: null as never }) as never, host);
  flush();
  return { host, emit, set: (v: Record<string, unknown>) => { setProps(() => v); flush(); }, dispose };
};
// Both kits draw the same DOM, apart from ids a component generates for itself.
const html = (h: HTMLElement) => h.innerHTML.replace(/\s(id|for|aria-labelledby|aria-describedby)="[^"]*"/g, "");

const CASES: Record<string, [Record<string, unknown>, Record<string, unknown>]> = {
  Button: [{ label: "Save", variant: "primary", size: "sm", disabled: false, loading: false }, { label: "Delete", variant: "danger", size: "md", disabled: true, loading: false }],
  Spinner: [{ size: 16 }, { size: 32 }],
  Skeleton: [{ lines: 3 }, { lines: 5 }],
  EmptyState: [{ title: "Nothing here", message: "Add one" }, { title: "Empty", message: "Try later" }],
  Copyable: [{ value: "abc-123", display: "abc" }, { value: "xyz", display: "xyz" }],
};

describe("generic adapter: a mapping draws what the hand-written adapter draws", () => {
  it("the mapped kit has exactly the components whose mapping can be generic", () => {
    for (const n of ["Button", "Copyable", "EmptyState", "Skeleton", "Spinner"]) expect(Object.keys(kit), n).toContain(n);
    // not generic yet: a table without "import", or one that says adapter: custom, stays hand-written
    expect(skipped.Card).toMatch(/import/);
    expect(Object.keys(skipped)).toContain("Tabs");
  });
  for (const [name, [first, second]] of Object.entries(CASES)) {
    it(`${name}: same DOM at first and after the props change`, () => {
      const hand = draw(AGUI_COMPONENTS[name], first), gen = draw(kit[name], first);
      expect(html(gen.host)).toBe(html(hand.host));
      expect(html(gen.host).length).toBeGreaterThan(0);
      hand.set(second);
      gen.set(second);
      expect(html(gen.host)).toBe(html(hand.host));
      hand.dispose();
      gen.dispose();
    });
  }
  it("Button: a click emits 'press' with no payload, like the hand-written one", () => {
    const hand = draw(AGUI_COMPONENTS.Button, CASES.Button[0]), gen = draw(kit.Button, CASES.Button[0]);
    (hand.host.querySelector("button") as HTMLButtonElement).click();
    (gen.host.querySelector("button") as HTMLButtonElement).click();
    // the same call; the generic one passes an explicit undefined payload
    const args = (m: typeof gen.emit) => m.mock.calls.map((c) => c.filter((x) => x !== undefined));
    expect(args(gen.emit)).toEqual([["press"]]);
    expect(args(gen.emit)).toEqual(args(hand.emit));
    hand.dispose();
    gen.dispose();
  });
});
