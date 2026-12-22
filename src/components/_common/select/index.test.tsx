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
      expectNoDiagnostics(artifact);
    });
  }

  it("without `value`, the chosen option stays chosen when the list opens again; with `value`, the prop decides", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(
      () => (
        <div>
          <Select options={OPTIONS}>
            <SelectTrigger id="free"><SelectPlaceholder>Pick</SelectPlaceholder></SelectTrigger>
            <SelectContent><For each={OPTIONS}>{(item) => <SelectItem item={item}>{item.value}</SelectItem>}</For></SelectContent>
          </Select>
        </div>
      ),
      host
    );
    flush();
    const trigger = host.querySelector("#free") as HTMLElement;
    trigger.click();
    flush();
    options()[1].click();
    flush();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.textContent).toContain("Vite 8");
    trigger.click();
    flush();
    expect(options().map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(trigger.textContent).toContain("Vite 8");
    dispose();
    host.remove();
  });

  it("each option knows its own position, so arrow keys move the highlight from the first to the next", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(
      () => (
        <Select options={OPTIONS}>
          <SelectTrigger><SelectPlaceholder>Pick</SelectPlaceholder></SelectTrigger>
          <SelectContent><For each={OPTIONS}>{(item) => <SelectItem item={item}>{item.value}</SelectItem>}</For></SelectContent>
        </Select>
      ),
      host
    );
    flush();
    (host.querySelector("[role=combobox]") as HTMLElement).click();
    flush();
    const hi = () => options().map((o) => (o.className.split(/\s+/).includes("bg-bg-surface-2") ? "1" : "0"));
    options()[0].dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
    flush();
    expect(hi()).toEqual(["1", "0"]);
    options()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    flush();
    expect(hi()).toEqual(["0", "1"]);
    options()[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    flush();
    expect((host.querySelector("[role=combobox]") as HTMLElement).textContent).toContain("Vite 8");
    dispose();
    host.remove();
  });
});
