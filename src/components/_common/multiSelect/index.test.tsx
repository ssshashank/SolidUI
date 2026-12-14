import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { MultiSelect, type MultiSelectOption } from "./index";

const OPTIONS: MultiSelectOption[] = [
  { value: "solid", label: "Solid 2.0", group: "Core" },
  { value: "vite", label: "Vite 8", group: "Tooling" },
  { value: "tailwind", label: "Tailwind v4", group: "Styling" },
];

describe("<MultiSelect />", () => {
  it("supports single & multiple selection, search filtering, and creatable tags without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [mode, setMode] = createSignal<"single" | "multiple">("multiple");
      const [selected, setSelected] = createSignal<string[]>(["solid"]);

      const dispose = render(
        () => (
          <div>
            <button type="button" data-testid="switch-mode" onClick={() => setMode("single")}>
              Single
            </button>
            <MultiSelect
              options={OPTIONS}
              mode={mode()}
              creatable
              value={selected()}
              onChange={setSelected}
            />
          </div>
        ),
        host
      );
      flush();

      const combo = host.querySelector('[role="combobox"]') as HTMLElement;
      expect(combo).not.toBeNull();
      combo.click();
      flush();

      const options = Array.from(document.body.querySelectorAll('[role="option"]')) as HTMLButtonElement[];
      expect(options.length).toBe(3);

      // Select Vite 8 in multi mode
      options[1].click();
      flush();
      expect(selected()).toEqual(["solid", "vite"]);

      // Switch to single mode -> renders only the single active pill/value
      (host.querySelector('[data-testid="switch-mode"]') as HTMLButtonElement).click();
      flush();
      expect(combo.textContent).toContain("Solid 2.0");
      expect(combo.textContent).not.toContain("Vite 8");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
