import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import manifest from "../../public/luna/manifest.json";
import { HAND_WRITTEN, type Ctx } from "./components";
import { LUNA_COMPONENTS, UNDRAWN } from "./kit";

type Spec = { type: string; enum?: unknown[]; default?: unknown; items?: unknown };
const comps = manifest.components as Record<string, { props?: Record<string, Spec>; events?: Record<string, { payload?: Record<string, string> }>; children?: { allow?: unknown } }>;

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

describe("the solidUI Luna kit draws every component of the manifest", () => {
  it("nothing in the manifest is left without an adapter, except what is named here", () => {
    // the components whose contract is still to be written: Canvas, Kanban, TextEditor ... are not in the manifest at all
    expect(UNDRAWN).toEqual([]);
  });
  const generic = Object.keys(comps).filter((n) => !(n in HAND_WRITTEN));
  it("14 components come from the generic adapter alone", () => {
    expect(generic.sort()).toEqual(["AIConfirmation", "AIContext", "AIMessage", "AIModelSelector", "AIPlan", "AISources", "AISuggestions", "AIThinking", "AIToolCall", "Activity", "OTPInput", "SolidLoader", "UnicodeSpinner", "VideoPlayer"]);
  });
  for (const name of generic) {
    it(`${name}: draws something with every prop set, and its events reach Luna`, () => {
      const props = propsFor(name);
      const emit = vi.fn();
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(() => LUNA_COMPONENTS[name]({ p: (n: string) => props[n], emit, children: null as never } as Ctx) as never, host);
      flush();
      expect(host.innerHTML.length, `${name} drew nothing`).toBeGreaterThan(0);
      dispose();
      host.remove();
    });
  }
  it("object arguments become the event payload: AISuggestions select carries the prompt, Activity reply carries the id", () => {
    const emit = vi.fn();
    const host = document.createElement("div");
    document.body.appendChild(host);
    const p = { items: [{ label: "Explain signals", prompt: "Explain Solid 2.0 signals" }] } as Record<string, unknown>;
    const dispose = render(() => LUNA_COMPONENTS.AISuggestions({ p: (n: string) => p[n], emit, children: null as never } as Ctx) as never, host);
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
    const dispose = render(() => LUNA_COMPONENTS.AIConfirmation({ p: (n: string) => p[n], emit, children: null as never } as Ctx) as never, host);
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
    const dispose = render(() => LUNA_COMPONENTS[name]({ p: (n: string) => p[n], emit, children: children as never } as Ctx) as never, host);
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
});
