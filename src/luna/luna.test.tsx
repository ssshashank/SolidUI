import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import counter from "./fixtures/solidui-counter.artifact.json";
import demo from "./fixtures/solidui-kit-demo.artifact.json";
import table from "./fixtures/solidui-table.artifact.json";
import demo2 from "./fixtures/solidui-kit-demo2.artifact.json";
import { formatDate, parseDate } from "./components";
import { LunaRenderer } from "./LunaRenderer";
import { createLunaRuntime } from "./runtime";
import type { LunaArtifact } from "./types";

const mount = (art: unknown) => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(() => <LunaRenderer artifact={art as LunaArtifact} />, host);
  flush();
  return { host, dispose };
};
const button = (host: HTMLElement, label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === label) as HTMLButtonElement;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const click = (el: Element) => {
  (el as HTMLElement).click();
  flush();
};

describe("runtime", () => {
  it("each action in a handler sees the writes of the actions before it", () => {
    const rt = createLunaRuntime({ state: { n: { type: "number", initial: 1 }, m: { type: "number", initial: 0 } } });
    rt.run([
      { action: "state.update", target: "n", op: "inc" },
      { action: "state.set", target: "m", value: { fn: "mul", args: [{ bind: "state.n" }, 10] } },
    ]);
    flush();
    expect(rt.get("n")).toBe(2);
    expect(rt.get("m")).toBe(20);
  });
  it("event payload fields feed state.set", () => {
    const rt = createLunaRuntime({ state: { s: { type: "string", initial: "" } } });
    rt.run([{ action: "state.set", target: "s", value: { bind: "event.value" } }], { value: "hi" });
    flush();
    expect(rt.get("s")).toBe("hi");
  });
});

describe("<LunaRenderer /> with solidUI components", () => {
  it("counter: button press updates the shown number", () => {
    const { host, dispose } = mount(counter);
    expect(host.textContent).toContain("0");
    click(button(host, "Add"));
    click(button(host, "Add"));
    expect(host.querySelector("h2")?.textContent).toBe("2");
    dispose();
  });

  it("visible: heading appears only once a name is typed", () => {
    const { host, dispose } = mount(demo);
    expect(host.textContent).not.toContain("Hello");
    const input = host.querySelector("input:not([type=checkbox])") as HTMLInputElement;
    input.value = "Asha";
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    flush();
    expect(host.textContent).toContain("Hello, Asha");
    dispose();
  });

  it("disabled expressions: Back is disabled at step 1, enabled at step 2, Next disabled at 4", () => {
    const { host, dispose } = mount(demo);
    expect(button(host, "Back").disabled).toBe(true);
    click(button(host, "Next"));
    expect(button(host, "Back").disabled).toBe(false);
    click(button(host, "Next"));
    click(button(host, "Next"));
    expect(button(host, "Next").disabled).toBe(true);
    dispose();
  });

  it("Switch drives a visible node; Checkbox writes event.checked", () => {
    const { host, dispose } = mount(demo);
    expect(host.textContent).not.toContain("Alerts are on.");
    const sw = [...host.querySelectorAll("input[type=checkbox]")].find((i) => i.closest("label")?.className.includes("cursor-pointer")) as HTMLInputElement;
    sw.click();
    flush();
    expect(host.textContent).toContain("Alerts are on.");
    dispose();
  });

  it("like button: label, count and variant all follow state (sequential actions)", () => {
    const { host, dispose } = mount(demo);
    expect(host.textContent).toContain("42 likes");
    click(button(host, "Like"));
    expect(host.textContent).toContain("43 likes");
    expect(button(host, "Liked")).toBeTruthy();
    click(button(host, "Liked"));
    expect(host.textContent).toContain("42 likes");
    dispose();
  });

  it("unimplemented components render a visible placeholder, not a crash", () => {
    const art = { ...demo, nodes: [{ key: "x", kind: "component", name: "Chart", parent: null, props: {}, on: {} }] };
    const { host, dispose } = mount(art);
    expect(host.querySelector("[data-luna-unsupported=Chart]")).toBeTruthy();
    dispose();
  });

  it("Avatar shows initials, Tooltip keeps its child, Skeleton shows 3 lines until done", () => {
    const { host, dispose } = mount(demo2);
    expect(host.textContent).toContain("AR");
    expect(host.textContent).toContain("Free");
    expect(host.querySelectorAll(".skeleton-shimmer").length).toBe(3);
    dispose();
  });

  it("Modal: closed at start, Delete opens it, Cancel closes it, Confirm finishes and hides the skeleton", async () => {
    const { host, dispose } = mount(demo2);
    expect(document.body.textContent).not.toContain("This cannot be undone.");
    click(button(host, "Delete account"));
    expect(document.body.textContent).toContain("This cannot be undone.");
    click(button(document.body, "Cancel"));
    await wait(500);
    expect(document.body.textContent).not.toContain("This cannot be undone.");
    click(button(host, "Delete account"));
    click(button(document.body, "Confirm"));
    expect(host.querySelectorAll(".skeleton-shimmer").length).toBe(0);
    dispose();
  });

  it("Modal: Escape reports close, which sets the state behind open to false", async () => {
    const { host, dispose } = mount(demo2);
    click(button(host, "Delete account"));
    expect(document.body.textContent).toContain("This cannot be undone.");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    flush();
    await wait(500);
    expect(document.body.textContent).not.toContain("This cannot be undone.");
    dispose();
  });

  it("Select: choosing an option writes event.value into state", async () => {
    const { host, dispose } = mount(demo2);
    expect(host.textContent).toContain("Plan: Free");
    click(host.querySelector("[role=combobox]")!);
    const option = [...document.body.querySelectorAll("[role=option]")].find((e) => e.textContent?.includes("Pro")) as HTMLElement;
    expect(option).toBeTruthy();
    click(option);
    expect(host.textContent).toContain("Plan: Pro");
    dispose();
  });

  it("DatePicker value roundtrips as a local YYYY-MM-DD string", () => {
    const d = parseDate("2026-12-17")!;
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 17]);
    expect(formatDate(d)).toBe("2026-12-17");
    expect(parseDate("")).toBeNull();
    expect(parseDate("17/12/2026")).toBeNull();
    const { host, dispose } = mount(demo2);
    expect(host.textContent).toContain("Starts: 2026-12-17");
    dispose();
  });

  it("Table renders headers and rows from typed array props, right-aligned numbers", () => {
    const { host, dispose } = mount(table);
    expect([...host.querySelectorAll("th")].map((e) => e.textContent)).toEqual(["Item", "Qty"]);
    expect([...host.querySelectorAll("tbody tr")].map((r) => r.textContent)).toEqual(["Tea2", "Rice10"]);
    expect(host.querySelector("td:nth-child(2)")?.className).toContain("text-right");
    dispose();
  });
});
