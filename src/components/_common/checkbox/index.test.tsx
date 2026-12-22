import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { describe, expect, it } from "vitest";
import { Checkbox, CheckboxGroup, CheckboxIndicator, CheckboxItem, CheckboxLabel } from "./index";
import type { CheckboxItemRecord } from "./context";

const ITEMS: CheckboxItemRecord[] = [
  { key: "read", value: "Read" },
  { key: "write", value: "Write" },
  { key: "admin", value: "Admin" },
];

describe("<Checkbox />", () => {
  it("respects reactive isMultiple changes between multi and single selection without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [isMultiple, setIsMultiple] = createSignal(true);
      const [selected, setSelected] = createSignal<CheckboxItemRecord[]>([]);

      const dispose = render(
        () => (
          <div>
            <button
              type="button"
              data-testid="mode"
              onClick={() => {
                setIsMultiple((m) => !m);
                setSelected([]);
              }}
            >
              Toggle
            </button>
            <Checkbox isMultiple={isMultiple()} value={selected} onValueChange={setSelected}>
              <CheckboxGroup>
                <For each={ITEMS}>
                  {(item) => (
                    <CheckboxItem item={item}>
                      <CheckboxLabel>{item.value}</CheckboxLabel>
                      <CheckboxIndicator />
                    </CheckboxItem>
                  )}
                </For>
              </CheckboxGroup>
            </Checkbox>
          </div>
        ),
        host
      );
      flush();

      const cards = host.querySelectorAll('[role="checkbox"]');
      expect(cards.length).toBe(3);
      expect([...cards].map((c) => c.getAttribute("aria-checked"))).toEqual(["false", "false", "false"]);

      // Multi mode: allows multiple selections
      (cards[0] as HTMLElement).click();
      flush();
      (cards[1] as HTMLElement).click();
      flush();
      expect(selected().map((s) => s.key)).toEqual(["read", "write"]);
      expect([...cards].map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "true", "false"]); // text, not an empty attribute

      // Switch to Single mode: only one selection at a time
      (host.querySelector('[data-testid="mode"]') as HTMLButtonElement).click();
      flush();

      (cards[0] as HTMLElement).click();
      flush();
      expect(selected().map((s) => s.key)).toEqual(["read"]);

      (cards[1] as HTMLElement).click();
      flush();
      expect(selected().map((s) => s.key)).toEqual(["write"]);

      // Clicking the already selected item in Single mode deselects it
      (cards[1] as HTMLElement).click();
      flush();
      expect(selected()).toEqual([]);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
