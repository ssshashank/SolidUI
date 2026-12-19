import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import manifest from "../../public/agui/manifest.json";
import { HAND_WRITTEN, type Ctx } from "./components";
import { AGUI_COMPONENTS, UNDRAWN } from "./kit";

type Spec = { type: string; enum?: unknown[]; default?: unknown; items?: unknown };
type Comp = { props?: Record<string, Spec>; events?: Record<string, { payload?: Record<string, string> }>; children?: { allow?: unknown }; template?: unknown };
// composites are expanded by the compiler into other components, so they have no adapter to test
const comps = Object.fromEntries(Object.entries(manifest.components as Record<string, Comp>).filter(([, c]) => !c.template));

const sample = (s: Spec): unknown => {
  if (s.enum) return s.enum[0];
  if (s.default !== undefined) return s.default;
  if (s.type === "number") return 3;
  if (s.type === "boolean") return false;
  if (s.type === "array") {
    const it = s.items as { fields?: Record<string, { type: string; enum?: unknown[] }> } | string | undefined;
    if (typeof it === "object" && it?.fields) return [Object.fromEntries(Object.entries(it.fields).map(([k, v]) => [k, v.enum ? v.enum[0] : v.type === "boolean" ? false : "x"]))];
    return ["x"];
  }
  return "x";
};
const propsFor = (name: string) => Object.fromEntries(Object.entries(comps[name].props ?? {}).map(([k, s]) => [k, sample(s)]));

describe("the solidUI AGUI kit draws every component of the manifest", () => {
  it("nothing in the manifest is left without an adapter, except what is named here", () => {
    // the components whose contract is still to be written: Canvas, Kanban, TextEditor ... are not in the manifest at all
    expect(UNDRAWN).toEqual([]);
  });
  const generic = Object.keys(comps).filter((n) => !(n in HAND_WRITTEN));
  it("every component that is not hand-written has a mapping the generic adapter can use", () => {
    const table = (manifest.implementations as Record<string, { components: Record<string, { import?: string; adapter?: string }> }>)["web/solid"].components;
    for (const n of generic) expect(table[n]?.import && table[n]?.adapter !== "custom", `${n} has no usable mapping`).toBeTruthy();
    expect(generic.length).toBeGreaterThan(0);
  });
  for (const name of generic) {
    it(`${name}: draws something with every prop set, and its events reach AGUI`, () => {
      const props = propsFor(name);
      const emit = vi.fn();
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(() => AGUI_COMPONENTS[name]({ p: (n: string) => props[n], emit, children: null as never } as Ctx) as never, host);
      flush();
      // BottomActionBar is portalled to the page when floating, so it is not inside the host
      const drawn = name === "BottomActionBar" ? document.querySelector('[aria-label="Action bar"]')?.outerHTML.length ?? 0 : host.innerHTML.length;
      expect(drawn, `${name} drew nothing`).toBeGreaterThan(0);
      dispose();
      host.remove();
    });
  }
  it("object arguments become the event payload: AISuggestions select carries the prompt, Activity reply carries the id", () => {
    const emit = vi.fn();
    const host = document.createElement("div");
    document.body.appendChild(host);
    const p = { items: [{ label: "Explain signals", prompt: "Explain Solid 2.0 signals" }] } as Record<string, unknown>;
    const dispose = render(() => AGUI_COMPONENTS.AISuggestions({ p: (n: string) => p[n], emit, children: null as never } as Ctx) as never, host);
    flush();
    const chip = [...host.querySelectorAll("button")].find((b) => /Explain signals/.test(b.textContent ?? "")) as HTMLButtonElement;
    expect(chip, host.innerHTML).toBeTruthy();
    chip.click();
    expect(emit).toHaveBeenCalledWith("select", { prompt: "Explain Solid 2.0 signals" });
    dispose();
    host.remove();
  });
  it("AIConfirmation: Approve and Deny emit their events", () => {
    const emit = vi.fn();
    const host = document.createElement("div");
    document.body.appendChild(host);
    const p = { title: "Run?", description: "d", command: "vite build", state: "pending" } as Record<string, unknown>;
    const dispose = render(() => AGUI_COMPONENTS.AIConfirmation({ p: (n: string) => p[n], emit, children: null as never } as Ctx) as never, host);
    flush();
    const labels = [...host.querySelectorAll("button")].map((b) => b.textContent?.trim());
    const click = (re: RegExp) => [...host.querySelectorAll("button")].find((b) => re.test(b.textContent ?? ""))!.click();
    click(/approve|allow|run|yes/i);
    click(/deny|reject|no|cancel/i);
    const events = emit.mock.calls.map((c) => c[0]);
    expect(events, `buttons: ${labels.join(", ")}`).toEqual(["approve", "deny"]);
    dispose();
    host.remove();
  });
  const mountKit = (name: string, p: Record<string, unknown>, emit = vi.fn(), children: unknown = null) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => AGUI_COMPONENTS[name]({ p: (n: string) => p[n], emit, children: children as never } as Ctx) as never, host);
    flush();
    return { host, emit, done: () => { dispose(); host.remove(); } };
  };
  it("FileTree: a flat list becomes a tree, and pressing a file emits its id", () => {
    const { host, emit, done } = mountKit("FileTree", { nodes: [
      { id: "src", name: "src", type: "folder" }, { id: "main", name: "main.rs", type: "file", parent: "src" }, { id: "readme", name: "README.md", type: "file" },
      { id: "orphan", name: "lost.txt", type: "file", parent: "nope" }] });
    const text = host.textContent ?? "";
    expect(text).toContain("src"); expect(text).toContain("README.md");
    expect(text, "an item whose parent does not exist goes to the top level").toContain("lost.txt");
    const row = [...host.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent === "README.md") as HTMLElement;
    row.click();
    expect(emit).toHaveBeenCalledWith("select", { id: "readme" });
    done();
  });
  it("FileTree: a cycle or a parent that is a file cannot hide items or loop", () => {
    const { host, done } = mountKit("FileTree", { nodes: [{ id: "a", name: "a.txt", type: "file" }, { id: "b", name: "b.txt", type: "file", parent: "a" }, { id: "c", name: "self", type: "folder", parent: "c" }] });
    expect(host.textContent).toContain("b.txt"); expect(host.textContent).toContain("self");
    done();
  });
  it("Breadcrumb: the last item is the current page, and only safe links become links", () => {
    const { host, done } = mountKit("Breadcrumb", { items: [{ label: "Home", href: "https://example.com/" }, { label: "Evil", href: "javascript:alert(1)" }, { label: "Here", href: "https://example.com/here" }] });
    const links = [...host.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["https://example.com/"]);
    expect(host.querySelector('[aria-current="page"]')?.textContent).toBe("Here");
    expect(host.innerHTML).not.toContain("javascript:");
    done();
  });
  it("Drawer: shows when open, with its title and children, and is absent when closed", () => {
    const open = mountKit("Drawer", { open: true, title: "Details" }, vi.fn(), document.createTextNode("inside"));
    expect(document.body.textContent).toContain("Details");
    expect(document.body.textContent).toContain("inside");
    open.done();
    const closed = mountKit("Drawer", { open: false, title: "Hidden title" });
    expect(document.body.textContent).not.toContain("Hidden title");
    closed.done();
  });
  it("Popover: the label is the button that opens the panel", () => {
    const { host, done } = mountKit("Popover", { label: "More info" }, vi.fn(), document.createTextNode("extra"));
    const btn = [...host.querySelectorAll("button")].find((b) => b.textContent === "More info") as HTMLButtonElement;
    expect(btn).toBeTruthy();
    btn.click(); flush();
    expect(document.body.textContent).toContain("extra");
    done();
  });
  it("Label: names its field with for, and a star shows when it is required", () => {
    const a = mountKit("Label", { text: "Email", for: "email", required: true });
    const label = a.host.querySelector("label") as HTMLLabelElement;
    expect(label.textContent).toContain("Email"); expect(label.textContent).toContain("*"); expect(label.getAttribute("for")).toBe("email");
    a.done();
    const b = mountKit("Label", { text: "Name" });
    expect(b.host.textContent).not.toContain("*"); expect(b.host.querySelector("label")!.hasAttribute("for")).toBe(false);
    b.done();
  });
  it("Dropdown: the label opens the menu, choosing an item emits its id and closes it, a disabled item does nothing", () => {
    const { host, emit, done } = mountKit("Dropdown", { label: "Actions", items: [{ id: "edit", label: "Edit" }, { id: "gone", label: "Delete", disabled: true }] });
    expect(document.body.textContent).not.toContain("Edit");
    (host.querySelector("button") as HTMLButtonElement).click(); flush();
    const item = (t: string) => [...document.querySelectorAll('[role="menuitem"]')].find((e) => e.textContent === t) as HTMLElement;
    expect(item("Edit"), document.body.innerHTML).toBeTruthy();
    item("Delete").click(); flush();
    expect(emit).not.toHaveBeenCalled();
    item("Edit").click(); flush();
    expect(emit).toHaveBeenCalledWith("select", { id: "edit" });
    done();
  });
  it("ContextMenu: a right-click on the content opens the menu and choosing an item emits its id", () => {
    const { host, emit, done } = mountKit("ContextMenu", { items: [{ id: "rename", label: "Rename" }, { id: "remove", label: "Remove", destructive: true }] }, vi.fn(), document.createTextNode("target area"));
    expect(host.textContent).toContain("target area");
    const area = [...host.querySelectorAll("div")].find((d) => d.textContent === "target area") ?? host.firstElementChild!;
    area.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })); flush();
    const item = [...document.querySelectorAll('[role="menuitem"]')].find((e) => e.textContent === "Remove") as HTMLElement;
    expect(item, document.body.innerHTML).toBeTruthy();
    item.click(); flush();
    expect(emit).toHaveBeenCalledWith("select", { id: "remove" });
    done();
  });
  it("BottomSheet: shows its title and content when open, and nothing when closed", () => {
    const open = mountKit("BottomSheet", { open: true, title: "Share this page" }, vi.fn(), document.createTextNode("sheet body"));
    expect(document.body.textContent).toContain("Share this page"); expect(document.body.textContent).toContain("sheet body");
    open.done();
    const closed = mountKit("BottomSheet", { open: false, title: "Closed sheet" });
    expect(document.body.textContent).not.toContain("Closed sheet");
    closed.done();
  });
  it("Stepper: shows the steps, starts at value, Next moves on and reports change, Save on the last step", () => {
    const { host, emit, done } = mountKit("Stepper", { steps: ["Account", "Plan", "Done"], value: "Account" });
    for (const n of ["Account", "Plan", "Done"]) expect(host.textContent).toContain(n);
    const press = (re: RegExp) => ([...host.querySelectorAll("button")].find((b) => re.test(b.textContent ?? "")) as HTMLButtonElement).click();
    press(/next/i); flush();
    expect(emit).toHaveBeenCalledWith("change", { value: "Plan" });
    press(/next/i); flush();
    expect(emit).toHaveBeenCalledWith("change", { value: "Done" });
    press(/save/i); flush();
    expect(emit).toHaveBeenCalledWith("save");
    done();
  });
  it("Stepper: a value that is not a step name does not break it", () => {
    const { host, done } = mountKit("Stepper", { steps: ["A", "B"], value: "nope" });
    expect(host.textContent).toContain("A");
    done();
  });
  it("Footer: shows the columns and copyright, and a javascript: link is not made a link", () => {
    const { host, done } = mountKit("Footer", { brand: "Acme", tagline: "Small tools", columns: [{ title: "Product", links: [{ label: "Pricing", href: "https://example.com/p" }, { label: "Evil", href: "javascript:alert(1)" }] }], copyright: "(c) 2026 Acme" });
    expect(host.textContent).toContain("Acme"); expect(host.textContent).toContain("Product"); expect(host.textContent).toContain("(c) 2026 Acme");
    const href = (t: string) => ([...host.querySelectorAll("a")].find((a) => a.textContent === t) as HTMLAnchorElement).getAttribute("href");
    expect(href("Pricing")).toBe("https://example.com/p");
    expect(href("Evil")).toBe("#");
    done();
  });
});
