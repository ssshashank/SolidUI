import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "./components";
import { AGUI_COMPONENTS } from "./kit";

const mount = (name: string, p: Record<string, unknown>, children: unknown = null) => {
  const emit = vi.fn();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(() => AGUI_COMPONENTS[name]({ p: (n: string) => p[n], emit, children: children as never } as Ctx) as never, host);
  flush();
  return { host, emit, done: () => { dispose(); host.remove(); } };
};
const mountSplit = (p: Record<string, unknown>, parts: string[]) => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(() => AGUI_COMPONENTS.ResizableSplit({ p: (n: string) => p[n], emit: vi.fn(), children: null as never, parts: parts.map((t) => <span>{t}</span>) } as Ctx) as never, host);
  flush();
  return { host, done: () => { dispose(); host.remove(); } };
};
const byLabel = (host: HTMLElement, re: RegExp) => [...host.querySelectorAll("button")].find((b) => re.test(b.getAttribute("aria-label") ?? b.textContent ?? "")) as HTMLButtonElement;

describe("ResizableSplit", () => {
  it("one pane per child with a draggable divider between each", () => {
    const { host, done } = mountSplit({ direction: "horizontal", sizes: [30, 70], height: 200 }, ["left", "right"]);
    expect(host.textContent).toContain("left");
    expect(host.textContent).toContain("right");
    expect(host.querySelectorAll("[role='separator']").length).toBe(1);
    expect((host.firstElementChild as HTMLElement).style.height).toBe("200px");
    done();
  });

  it("three children get two dividers; a vertical split is vertical", () => {
    const v = mountSplit({ direction: "vertical" }, ["a", "b", "c"]);
    const h = mountSplit({ direction: "horizontal" }, ["a", "b", "c"]);
    expect(v.host.querySelectorAll("[role='separator']").length).toBe(2);
    expect(v.host.querySelector("[role='separator']")!.getAttribute("aria-orientation")).not.toBe(h.host.querySelector("[role='separator']")!.getAttribute("aria-orientation"));
    v.done();
    h.done();
  });

  it("sizes that do not match the number of children, and a silly height, do not break it", () => {
    const { host, done } = mountSplit({ sizes: [10], height: 99999 }, ["a", "b"]);
    expect(host.textContent).toContain("a");
    expect((host.firstElementChild as HTMLElement).style.height).toBe("1200px");
    done();
  });
});

describe("ResizableSplit nested (the gallery example)", () => {
  it("a horizontal split holding a vertical one draws both, with two dividers", async () => {
    const gallery = (await import("./gallery.json")).default;
    const { AguiRenderer } = await import("./AguiRenderer");
    const item = gallery.items.find((i) => i.name === "ResizableSplit")!;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => <AguiRenderer artifact={item.artifact as never} />, host);
    flush();
    for (const t of ["One", "Two (Top)", "Three (Bottom)"]) expect(host.textContent).toContain(t);
    expect(host.querySelectorAll("[role='separator']").length).toBe(2);
    expect(host.querySelectorAll("[data-panel-group-direction='vertical']").length).toBe(1);
    expect(host.querySelectorAll("[data-panel-group-direction='horizontal']").length).toBe(1);
    dispose();
    host.remove();
  });
});

describe("components added from the rest of solidUI", () => {
  it("Pills: one label per item", () => {
    const { host, done } = mount("Pills", { labels: ["design", "backend", 3] });
    for (const t of ["design", "backend", "3"]) expect(host.textContent).toContain(t);
    done();
  });

  it("InlineCitation: shows the words, and a source that is not https is not linked", () => {
    const ok = mount("InlineCitation", { text: "batches updates", title: "Docs", url: "https://docs.solidjs.com" });
    expect(ok.host.textContent).toContain("batches updates");
    ok.done();
    const bad = mount("InlineCitation", { text: "words", url: "javascript:alert(1)" });
    expect(bad.host.innerHTML).not.toContain("javascript:");
    bad.done();
  });

  it("Highlighter: the text is escaped, never run as HTML", () => {
    const { host, done } = mount("Highlighter", { text: "<img src=x onerror=alert(1)> and <b>bold</b>" });
    expect(host.querySelector("img[src='x']")).toBeNull();
    expect(host.textContent).toContain("<img src=x onerror=alert(1)>");
    done();
  });

  it("PromptInput: Enter sends the typed text and clears the box; an empty box sends nothing", () => {
    const { host, emit, done } = mount("PromptInput", { placeholder: "Ask" });
    const ta = host.querySelector("textarea") as HTMLTextAreaElement;
    ta.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); flush();
    expect(emit, "empty box").not.toHaveBeenCalled();
    ta.value = "hello"; ta.dispatchEvent(new Event("input", { bubbles: true })); flush();
    ta.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); flush();
    expect(emit).toHaveBeenCalledWith("submit", { text: "hello" });
    expect(ta.value).toBe("");
    done();
  });

  it("AISources: a source whose address is a script is shown, but it is no link", () => {
    const { host, done } = mount("AISources", { sources: [{ title: "Docs", url: "https://docs.solidjs.com/" }, { title: "Evil", url: "javascript:alert(1)" }] });
    host.querySelector("button")!.click(); flush();
    const [ok, evil] = [...host.querySelectorAll("a")];
    expect(ok.getAttribute("href")).toBe("https://docs.solidjs.com/");
    expect(evil.textContent).toContain("Evil");
    expect(evil.hasAttribute("href")).toBe(false);
    done();
  });

  it("Carousel: next emits slideChange with the number, and a slide with an http image shows no picture", () => {
    const { host, emit, done } = mount("Carousel", { slides: [{ title: "A" }, { title: "B", image: "http://x.test/a.png", alt: "no" }], loop: true });
    byLabel(host, /next slide/i).click(); flush();
    expect(emit).toHaveBeenCalledWith("slideChange", { index: 1 });
    expect(host.querySelector("img")).toBeNull();
    done();
  });

  it("BottomNavbar: pressing a destination emits change with its id", () => {
    const { host, emit, done } = mount("BottomNavbar", { items: [{ id: "home", label: "Home" }, { id: "inbox", label: "Inbox", badge: "3" }], value: "home" });
    byLabel(host, /inbox/i).click(); flush();
    expect(emit).toHaveBeenCalledWith("change", { value: "inbox" });
    expect(host.textContent).toContain("3");
    done();
  });

  it("VirtualizedTable: draws the rows it is given, and nothing breaks with no rows", () => {
    const t = mount("VirtualizedTable", { columns: [{ key: "name", label: "Name" }], rows: [{ id: "1", name: "Asha" }, { id: "2", name: "Dev" }], height: 200 });
    expect(t.host.textContent).toContain("Asha");
    t.done();
    const e = mount("VirtualizedTable", { columns: [{ key: "name", label: "Name" }], rows: [], emptyMessage: "Nothing here" });
    expect(e.host.textContent).toContain("Nothing here");
    e.done();
    const none = mount("VirtualizedTable", {});
    expect(none.host.innerHTML.length).toBeGreaterThan(0);
    none.done();
  });

  it("Kanban: cards sit in the column they name, a person's name becomes initials, and a missing list draws an empty board", () => {
    const k = mount("Kanban", { columns: [{ id: "a", title: "To do" }, { id: "b", title: "Done" }], cards: [{ id: "1", title: "Write spec", column: "a", assignee: "Asha Rao" }] });
    expect(k.host.textContent).toContain("Write spec");
    expect(k.host.textContent).toContain("AR");
    k.done();
    const e = mount("Kanban", {});
    expect(e.host.innerHTML.length).toBeGreaterThan(0);
    e.done();
  });

  it("FileUpload: lists the files; removing a finished one emits remove, cancelling an upload emits cancel", () => {
    const { host, emit, done } = mount("FileUpload", { title: "Upload", files: [{ id: "f1", name: "Brochure.pdf", sizeBytes: 2048, status: "done" }, { id: "f2", name: "Big.zip", sizeBytes: 4096, status: "uploading", progress: 30 }] });
    expect(host.textContent).toContain("Brochure.pdf");
    byLabel(host, /remove brochure/i).click(); flush();
    expect(emit).toHaveBeenCalledWith("remove", { id: "f1" });
    byLabel(host, /cancel upload big/i).click(); flush();
    expect(emit).toHaveBeenCalledWith("cancel", { id: "f2" });
    done();
  });

  it("FileUpload: adding files emits the names as a list, as text and the first file as an object", () => {
    const { host, emit, done } = mount("FileUpload", { title: "Upload", files: [] });
    const input = host.querySelector('input[type="file"]') as HTMLInputElement;
    const files = [new File(["abc"], "cv.pdf"), new File(["x"], "photo.png")];
    Object.defineProperty(input, "files", { value: files });
    input.dispatchEvent(new Event("change", { bubbles: true })); flush();
    expect(emit).toHaveBeenCalledWith("add", { count: 2, names: "cv.pdf, photo.png", files: ["cv.pdf", "photo.png"], first: { name: "cv.pdf", size: 3 } });
    done();
  });

  it("VirtualizedTable: choosing rows emits the ids as a list and as text", () => {
    const { host, emit, done } = mount("VirtualizedTable", { columns: [{ key: "name", label: "Name" }], rows: [{ id: "r1", name: "Asha" }, { id: "r2", name: "Dev" }], selectable: true, height: 200 });
    const boxes = [...host.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[];
    const row = boxes.find((b) => /asha/i.test(b.getAttribute("aria-label") ?? "")) ?? boxes[boxes.length - 2];
    row.click(); flush();
    const call = emit.mock.calls.find((c: unknown[]) => c[0] === "select");
    expect(call?.[1]).toEqual({ keys: "r1", selected: ["r1"] });
    done();
  });

  it("VirtualizedTable: the selected set ticks those rows (a number id matches its text); without it the table keeps its own", () => {
    const rowsP = [{ id: "r1", name: "Asha" }, { id: 2, name: "Dev" }, { id: "r3", name: "Mia" }];
    const ticked = (host: HTMLElement) => ([...host.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[]).filter((b) => b.checked).length;
    const a = mount("VirtualizedTable", { columns: [{ key: "name", label: "Name" }], rows: rowsP, selectable: true, height: 200, selected: ["r1", "2"] });
    expect(ticked(a.host)).toBe(2);
    expect(a.host.textContent).toContain("2 selected");
    a.done();
    const b = mount("VirtualizedTable", { columns: [{ key: "name", label: "Name" }], rows: rowsP, selectable: true, height: 200 });
    expect(ticked(b.host)).toBe(0);
    b.done();
  });

  it("Stack: children are layers in one grid cell, placed by align (center by default)", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => AGUI_COMPONENTS.Stack({ p: (n: string) => ({ align: "topRight" } as Record<string, unknown>)[n], emit: vi.fn(), children: null as never, parts: [<div>back</div>, <span>front</span>] } as Ctx) as never, host);
    flush();
    const el = host.firstElementChild as HTMLElement;
    expect(el.className).toBe("agui-layers");
    expect(el.dataset.align).toBe("topRight");
    expect([...el.children].map((x) => x.className + ":" + x.textContent)).toEqual(["agui-layer:back", "agui-layer:front"]);
    dispose();
    host.remove();
    const b = mount("Stack", {}, [<div>back</div>]);
    expect((b.host.firstElementChild as HTMLElement).dataset.align).toBe("center");
    b.done();
  });

  it("DiffViewer: draws the files of the diff text, and nothing for text that is not a diff", () => {
    const d = mount("DiffViewer", { diff: "--- a/x.ts\n+++ b/x.ts\n@@ -1 +1 @@\n-old line\n+new line\n" });
    expect(d.host.textContent).toContain("x.ts");
    expect(d.host.textContent).toContain("new line");
    d.done();
    const n = mount("DiffViewer", { diff: "hello" });
    expect(n.host.innerHTML.length).toBeGreaterThan(0);
    n.done();
  });

  it("Canvas: draws the boxes it is given", () => {
    const { host, done } = mount("Canvas", { nodes: [{ id: "a", label: "Start", x: 10, y: 10 }], edges: [{ from: "a", to: "missing" }], height: 300 });
    expect(host.textContent).toContain("Start");
    done();
  });
});

describe("Input and DatePicker check themselves", () => {
  const type = (input: HTMLInputElement, v: string) => { input.value = v; input.dispatchEvent(new InputEvent("input", { bubbles: true })); flush(); };
  const leave = (input: HTMLInputElement) => { input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); input.dispatchEvent(new FocusEvent("blur")); flush(); };
  it("change carries valid; the error shows only after blur", () => {
    const { host, emit, done } = mount("Input", { label: "Email", inputType: "email", required: true, value: "" });
    const input = host.querySelector("input")!;
    expect(host.textContent).not.toMatch(/required|valid/i);
    expect(host.textContent).toContain("*");
    type(input, "nope");
    expect(emit).toHaveBeenLastCalledWith("change", { value: "nope", valid: false });
    type(input, "a@b.co");
    expect(emit).toHaveBeenLastCalledWith("change", { value: "a@b.co", valid: true });
    done();
  });
  it("blur event fires with valid, and an error from the document shows at once", () => {
    const a = mount("Input", { value: "", required: true });
    leave(a.host.querySelector("input")!);
    expect(a.emit).toHaveBeenCalledWith("blur", { value: "", valid: false });
    a.done();
    const b = mount("Input", { value: "x", error: "Passwords do not match" });
    expect(b.host.textContent).toContain("Passwords do not match");
    expect(b.host.querySelector("input")!.getAttribute("aria-invalid")).toBe("true");
    b.done();
  });
  it("the error text can be replaced by message", () => {
    const { host, done } = mount("Input", { value: "", required: true, message: "Tell us your name", error: "" });
    leave(host.querySelector("input")!);
    expect(host.textContent).toContain("Tell us your name");
    done();
  });
  it("checks: each rule shows its own message after blur, and valid follows them", () => {
    const checks = [{ rule: "required", message: "Email is required" }, { rule: "email", message: "Enter a valid email" }, { rule: "minLength", value: 8, message: "At least 8 characters" }];
    const { host, emit, done } = mount("Input", { label: "Email", value: "", checks });
    const input = host.querySelector("input")!;
    leave(input);
    expect(host.textContent).toContain("Email is required");
    host.remove(); // a new field per value: the component reads value from its props
    done();
    const b = mount("Input", { label: "Email", value: "nope", checks });
    leave(b.host.querySelector("input")!);
    expect(b.host.textContent).toContain("Enter a valid email");
    expect(b.emit).toHaveBeenCalledWith("blur", { value: "nope", valid: false });
    b.done();
    const c = mount("Input", { label: "Email", value: "a@b.co", checks });
    leave(c.host.querySelector("input")!);
    expect(c.host.textContent).toContain("At least 8 characters");
    c.done();
    const d = mount("Input", { label: "Email", value: "long@example.com", checks });
    leave(d.host.querySelector("input")!);
    expect(d.host.textContent).not.toMatch(/required|valid email|8 characters/i);
    expect(d.emit).toHaveBeenCalledWith("blur", { value: "long@example.com", valid: true });
    d.done();
    void emit;
  });
  it("DatePicker shows an error from the document and a message for an end before the start", () => {
    const { host, done } = mount("DatePicker", { label: "End", required: true, min: "2026-12-20", value: "2026-12-10", message: "End cannot be before the start" });
    expect(host.textContent).toContain("End cannot be before the start");
    done();
    const ok = mount("DatePicker", { label: "End", min: "2026-12-20", value: "2026-12-25" });
    expect(ok.host.querySelector("[data-form-error]")).toBeNull();
    ok.done();
  });
});

describe("landing page blocks", () => {
  it("Navbar: brand, links and an action; an unsafe link becomes #", () => {
    const { host, emit, done } = mount("Navbar", { brand: "Acme", links: [{ label: "Docs", href: "/docs" }, { label: "Bad", href: "javascript:alert(1)" }, { label: "Proto", href: "//evil.com" }], actionLabel: "Sign up" });
    expect(host.textContent).toContain("Acme");
    const hrefs = [...host.querySelectorAll("nav a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/docs", "#", "#"]);
    (host.querySelector("button") as HTMLButtonElement).click();
    expect(emit).toHaveBeenCalledWith("action");
    done();
  });
  it("a button with a safe href is a link, and an unsafe href falls back to a button", () => {
    const a = mount("Hero", { title: "T", primaryLabel: "Go", primaryHref: "https://example.com/x", secondaryLabel: "Hmm", secondaryHref: "javascript:alert(1)" });
    expect(a.host.querySelector("a[href='https://example.com/x']")?.textContent).toBe("Go");
    expect(a.host.querySelector("a[href^='javascript']")).toBeNull();
    const b = [...a.host.querySelectorAll("button")].find((x) => x.textContent === "Hmm") as HTMLButtonElement;
    b.click();
    expect(a.emit).toHaveBeenCalledWith("secondary");
    a.done();
  });
  it("Hero does not show an http image, and no buttons when none are given", () => {
    const ok = mount("Hero", { title: "T", image: "https://example.com/p.png", imageAlt: "shot" });
    expect(ok.host.querySelector("img")?.getAttribute("alt")).toBe("shot");
    expect(ok.host.querySelectorAll("a, button").length).toBe(0);
    ok.done();
    const bad = mount("Hero", { title: "T", image: "http://example.com/p.png" });
    expect(bad.host.querySelector("img")).toBeNull();
    bad.done();
  });
  it("a picture of the site itself is shown, another host written as //host is not", () => {
    const pic = (src: string) => { const m = mount("Hero", { title: "T", image: src, imageAlt: "shot" }); const got = m.host.querySelector("img")?.getAttribute("src") ?? null; m.done(); return got; };
    expect(pic("/photo.jpg")).toBe("/photo.jpg");
    for (const bad of ["//evil.com/p.png", "/\\evil.com/p.png", "/\t/evil.com/p.png", "/\n/evil.com/p.png", "javascript:alert(1)", "data:image/svg+xml,x"]) expect(pic(bad)).toBe(null);
    const t = mount("Testimonial", { quote: "Great", name: "Priya Shah", avatar: "/priya.jpg" });
    expect(t.host.querySelector("img")!.getAttribute("src")).toBe("/priya.jpg");
    t.done();
  });

  it("a phone number can be a link", () => {
    const a = mount("Hero", { title: "T", primaryLabel: "Call us", primaryHref: "tel:+441130000000" });
    expect(a.host.querySelector("a")!.getAttribute("href")).toBe("tel:+441130000000");
    a.done();
    const bad = mount("Hero", { title: "T", primaryLabel: "Go", primaryHref: "/\t/evil.com" });
    expect(bad.host.querySelector("a")).toBe(null);
    bad.done();
    const b = mount("Navbar", { brand: "Acme", links: [{ label: "Call", href: "tel:+441130000000" }] });
    expect(b.host.querySelector('a[href="tel:+441130000000"]')).not.toBe(null);
    b.done();
  });

  it("Hero text is text, not HTML", () => {
    const { host, done } = mount("Hero", { title: "<img src=x onerror=alert(1)>" });
    expect(host.querySelector("h1 img")).toBeNull();
    expect(host.querySelector("h1")?.textContent).toBe("<img src=x onerror=alert(1)>");
    done();
  });
  it("Section: heading and children; tone picks a background", () => {
    const { host, done } = mount("Section", { title: "Features", subtitle: "Three", tone: "brand" }, <span>inside</span>);
    expect(host.querySelector("h2")?.textContent).toBe("Features");
    expect(host.textContent).toContain("inside");
    expect(host.firstElementChild!.className).toContain("bg-primary-600");
    done();
  });
  it("PricingPlan lists features, marks the highlighted one and fires choose", () => {
    const { host, emit, done } = mount("PricingPlan", { name: "Pro", price: "$19", period: "/month", features: ["A", "B", 3], highlighted: true, badge: "Most popular", ctaLabel: "Go Pro" });
    expect([...host.querySelectorAll("li")].map((l) => l.textContent?.replace("✓", "").trim())).toEqual(["A", "B", "3"]);
    expect(host.textContent).toContain("Most popular");
    (host.querySelector("button") as HTMLButtonElement).click();
    expect(emit).toHaveBeenCalledWith("choose");
    done();
    const plain = mount("PricingPlan", { name: "Free", price: "$0", badge: "Most popular" });
    expect(plain.host.textContent).not.toContain("Most popular");
    plain.done();
  });
  it("Testimonial shows initials without an avatar, and not for an http avatar", () => {
    const a = mount("Testimonial", { quote: "Great", name: "Priya Shah" });
    expect(a.host.textContent).toContain("PS");
    a.done();
    const b = mount("Testimonial", { quote: "Great", name: "Priya Shah", avatar: "http://x.com/a.png" });
    expect(b.host.querySelector("img")).toBeNull();
    b.done();
  });
  it("CallToAction fires press, or links when it has an href", () => {
    const a = mount("CallToAction", { title: "Go", buttonLabel: "Start" });
    (a.host.querySelector("button") as HTMLButtonElement).click();
    expect(a.emit).toHaveBeenCalledWith("press");
    a.done();
    const b = mount("CallToAction", { title: "Go", buttonLabel: "Start", buttonHref: "#signup" });
    expect(b.host.querySelector("a")?.getAttribute("href")).toBe("#signup");
    b.done();
  });
  it("Feature without an icon draws no icon box", () => {
    const { host, done } = mount("Feature", { title: "Fast", text: "Quick" });
    expect(host.querySelector("[aria-hidden]")).toBeNull();
    expect(host.textContent).toContain("Quick");
    done();
  });
});

describe("Feature icon", () => {
  it("an icon name draws the library icon, anything else is shown as text", () => {
    const named = mount("Feature", { title: "Boxes", icon: "box" });
    expect(named.host.querySelector("[aria-hidden] svg")).not.toBeNull();
    expect(named.host.querySelector("[aria-hidden]")!.textContent).toBe("");
    named.done();
    const emoji = mount("Feature", { title: "Fast", icon: "⚡" });
    expect(emoji.host.querySelector("[aria-hidden]")!.textContent).toBe("⚡");
    emoji.done();
  });
});
