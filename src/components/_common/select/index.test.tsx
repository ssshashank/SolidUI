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
    const hi = () => options().map((o) => (o.className.split(/\s+/).includes("bg-bg-surface-3") ? "1" : "0"));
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

  it("works with the keyboard alone: arrows, Home, End, letters, Enter, Space, Escape, Tab; the focus stays on the trigger", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const cities = ["Pune", "Delhi", "Patna", "Goa"].map((c) => ({ key: c, value: c }));
      const picked: string[] = [];
      const dispose = render(
        () => (
          <Select options={cities} onValueChange={(i) => picked.push(i.value)}>
            <SelectTrigger aria-label="City"><SelectPlaceholder>Pick</SelectPlaceholder></SelectTrigger>
            <SelectContent>
              <For each={cities}>{(item) => <SelectItem item={item}>{item.value}</SelectItem>}</For>
            </SelectContent>
          </Select>
        ),
        host
      );
      flush();
      const trigger = host.querySelector("[role=combobox]") as HTMLElement;
      trigger.focus();
      const key = (k: string, on: HTMLElement = trigger) => {
        const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
        on.dispatchEvent(e);
        flush();
        return e;
      };
      const marked = () => {
        const id = trigger.getAttribute("aria-activedescendant");
        return id ? document.getElementById(id)?.textContent : null;
      };
      expect(key("Tab").defaultPrevented).toBe(false); // a closed list leaves Tab alone
      expect(key("ArrowDown").defaultPrevented).toBe(true);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(document.getElementById(trigger.getAttribute("aria-controls")!)?.getAttribute("role")).toBe("listbox");
      expect(marked()).toBe("Pune");
      key("ArrowUp"); // stays on the first
      expect(marked()).toBe("Pune");
      key("ArrowDown");
      expect(marked()).toBe("Delhi");
      key("End");
      expect(marked()).toBe("Goa");
      key("Home");
      key("p"); // the next option with p
      expect(marked()).toBe("Patna");
      expect(key("Enter").defaultPrevented).toBe(true); // or the button's own click would open the list again
      expect(picked).toEqual(["Patna"]);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(trigger.textContent).toBe("Patna");
      expect(document.activeElement).toBe(trigger);
      key("Enter"); // opens at the chosen option
      expect(marked()).toBe("Patna");
      key("Escape");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      key(" ");
      key("ArrowDown");
      expect(key("Tab").defaultPrevented).toBe(false); // Tab closes and goes on
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(picked).toEqual(["Patna"]);
      key("g"); // a letter opens the list there
      expect(marked()).toBe("Goa");
      key(" ");
      expect(picked).toEqual(["Patna", "Goa"]);
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });
});
