import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { describe, expect, it } from "vitest";
import { Select, SelectContent, SelectItem, SelectPlaceholder, SelectTrigger } from "./index";

const OPTIONS = [
  { key: "solid", value: "Solid 2.0" },
  { key: "vite", value: "Vite 8" },
];
const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")];

describe("<Select />", () => {
  for (const multi of [false, true]) {
    it(`${multi ? "multi" : "single"}: aria-expanded and aria-selected read true / false; options carry no menu attributes`, async () => {
      const { artifact } = await captureArtifact(() => {
        const host = document.createElement("div");
        document.body.appendChild(host);
        const dispose = render(
          () => (
            <Select options={OPTIONS} isMultiple={multi}>
              <SelectTrigger>
                <SelectPlaceholder>Pick one</SelectPlaceholder>
              </SelectTrigger>
              <SelectContent>
                <For each={OPTIONS}>{(item) => <SelectItem item={item}>{item.value}</SelectItem>}</For>
              </SelectContent>
            </Select>
          ),
          host
        );
        flush();
        const trigger = host.querySelector("[role=combobox]") as HTMLElement;
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        trigger.click();
        flush();
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        expect(options().map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "false"]);
        expect(options().every((o) => !o.hasAttribute("aria-expanded") && !o.hasAttribute("aria-haspopup"))).toBe(true);
        const list = document.querySelector("[role=listbox]");
        expect(list?.getAttribute("aria-multiselectable")).toBe(multi ? "true" : null);
        options()[1].click();
        flush();
        if (multi) expect(options().map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "true"]);
        else expect(trigger.getAttribute("aria-expanded")).toBe("false"); // a single select closes on choose
        dispose();
        host.remove();
      });
      // the Select's own older findings, not about aria (left for a separate fix): `items` read in an effect callback,
      // and the content element relayed through an effect
      expectNoDiagnostics(artifact, { allow: ["STRICT_READ_UNTRACKED", "EFFECT_RELAY_TEAR"] });
    });
  }
});
