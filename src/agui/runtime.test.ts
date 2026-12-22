import { describe, expect, it } from "vitest";
import { createAguiRuntime } from "./runtime";
import type { AguiAction } from "./types";

const art = {
  state: {
    cards: { type: "array", items: { fields: { id: "string", column: "string", n: "number" } }, initial: [{ id: "a", column: "todo", n: 1 }, { id: "b", column: "todo", n: 2 }, { id: "b", column: "todo", n: 3 }] },
    tags: { type: "array", items: "string", initial: ["x"] },
    pick: { type: "string", initial: "b" },
  },
} as const;
const make = () => createAguiRuntime(art as never);
const run = (rt: ReturnType<typeof make>, a: Partial<AguiAction>, payload?: Record<string, unknown>) => rt.run([a as AguiAction], payload);
const tick = () => new Promise((r) => setTimeout(r, 0));
const cards = (rt: ReturnType<typeof make>) => rt.get("cards") as { id: string; column: string; n: number }[];

describe("solid engine: list actions", () => {
  it("append builds an item from every field and converts types", async () => {
    const rt = make();
    run(rt, { action: "list.append", target: "cards", value: { id: "c", column: "done", n: "7" as never } });
    await tick();
    expect(cards(rt).at(-1)).toEqual({ id: "c", column: "done", n: 7 });
    run(rt, { action: "list.append", target: "tags", value: { bind: "state.pick" } });
    await tick();
    expect(rt.get("tags")).toEqual(["x", "b"]);
  });
  it("remove and set by index", async () => {
    const rt = make();
    run(rt, { action: "list.set", target: "cards", index: 1, field: "column", value: "done" });
    await tick();
    expect(cards(rt).map((c) => c.column)).toEqual(["todo", "done", "todo"]);
    run(rt, { action: "list.remove", target: "cards", index: 0 });
    await tick();
    expect(cards(rt).map((c) => c.n)).toEqual([2, 3]);
    run(rt, { action: "list.remove", target: "cards", index: 9 });
    await tick();
    expect(cards(rt).length).toBe(2);
  });
  it("where picks the first match; several fields mean and; no match changes nothing", async () => {
    const rt = make();
    run(rt, { action: "list.set", target: "cards", where: { id: { bind: "event.id" } }, field: "column", value: { bind: "event.column" } }, { id: "b", column: "done" });
    await tick();
    expect(cards(rt).map((c) => c.column)).toEqual(["todo", "done", "todo"]);
    run(rt, { action: "list.remove", target: "cards", where: { id: "b", n: 3 } });
    await tick();
    expect(cards(rt).map((c) => c.n)).toEqual([1, 2]);
    const before = cards(rt);
    run(rt, { action: "list.remove", target: "cards", where: { id: "zzz" } });
    await tick();
    expect(cards(rt)).toBe(before);
    run(rt, { action: "list.set", target: "cards", where: { id: { bind: "event.nope" } }, field: "n", value: 0 }, { id: "a" });
    await tick();
    expect(cards(rt)).toBe(before);
  });
  it("where sees earlier actions of the same handler, and clear empties", async () => {
    const rt = make();
    rt.run([
      { action: "state.set", target: "pick", value: "a" },
      { action: "list.remove", target: "cards", where: { id: { bind: "state.pick" } } },
    ] as AguiAction[]);
    await tick();
    expect(cards(rt).map((c) => c.id)).toEqual(["b", "b"]);
    run(rt, { action: "list.clear", target: "cards" });
    await tick();
    expect(cards(rt)).toEqual([]);
  });
  it("length counts an array and an undeclared initial is an empty list", async () => {
    const rt = createAguiRuntime({ state: { l: { type: "array", items: "string" } } } as never);
    await tick();
    expect(rt.value({ fn: "length", args: [{ bind: "state.l" }] })).toBe(0);
    rt.run([{ action: "list.append", target: "l", value: "q" } as AguiAction]);
    await tick();
    expect(rt.value({ fn: "length", args: [{ bind: "state.l" }] })).toBe(1);
  });

  it("sets keep each value once; has and length follow", async () => {
    const rt = createAguiRuntime({ state: { p: { type: "set", items: "string", initial: ["a"] } } } as never);
    const has = (x: string) => rt.value({ fn: "has", args: [{ bind: "state.p" }, x] });
    run(rt, { action: "set.add", target: "p", value: "b" });
    run(rt, { action: "set.add", target: "p", value: "b" });
    await tick();
    expect(rt.get("p")).toEqual(["a", "b"]);
    expect(has("b")).toBe(true);
    run(rt, { action: "set.toggle", target: "p", value: "a" });
    await tick();
    expect(rt.get("p")).toEqual(["b"]);
    expect(has("a")).toBe(false);
    run(rt, { action: "set.remove", target: "p", value: "zzz" });
    await tick();
    expect(rt.get("p")).toEqual(["b"]);
    run(rt, { action: "set.clear", target: "p" });
    await tick();
    expect(rt.get("p")).toEqual([]);
  });

  it("numbers follow the Rust rules: junk, NaN and infinity become 0, so a set never holds two NaN", async () => {
    const rt = createAguiRuntime({ state: { n: { type: "set", items: "number", initial: [1] } } } as never);
    for (const v of ["abc", "abc", "0x10", "inf", "1e400", " 7 ", "-0"]) run(rt, { action: "set.add", target: "n", value: v });
    await tick();
    expect(rt.get("n")).toEqual([1, 0, 7]);
    run(rt, { action: "set.toggle", target: "n", value: "abc" });
    await tick();
    expect(rt.get("n")).toEqual([1, 7]);
  });
  it("clearing an empty list or set writes nothing", async () => {
    const rt = createAguiRuntime({ state: { p: { type: "set", items: "string", initial: [] } } } as never);
    const before = rt.get("p");
    run(rt, { action: "set.clear", target: "p" });
    await tick();
    expect(rt.get("p")).toBe(before);
  });
});

describe("solid engine: object state and set.replace (same as the Rust runtime)", () => {
  const art2 = {
    state: {
      user: { type: "object", fields: { name: "string", age: "number", admin: "boolean" }, initial: { name: "Asha", age: 30 } },
      picked: { type: "set", items: "string", initial: ["z"] },
      ids: { type: "set", items: "number", initial: [] },
    },
  } as const;
  it("fields start from initial or empty, change one at a time", async () => {
    const rt = createAguiRuntime(art2 as never);
    expect(rt.get("user")).toEqual({ name: "Asha", age: 30, admin: false });
    expect(rt.value({ bind: "state.user.name" })).toBe("Asha");
    rt.run([{ action: "state.set", target: "user.name", value: "Ravi" } as AguiAction, { action: "state.update", target: "user.age", op: "inc", by: 5 } as AguiAction,
      { action: "state.update", target: "user.admin", op: "toggle" } as AguiAction]);
    await tick();
    expect(rt.get("user")).toEqual({ name: "Ravi", age: 35, admin: true });
    rt.run([{ action: "state.set", target: "user.age", value: "41" } as AguiAction]);
    await tick();
    expect(rt.get("user")).toEqual({ name: "Ravi", age: 41, admin: true });
  });
  it("set.replace splits text into unique members", async () => {
    const rt = createAguiRuntime(art2 as never);
    rt.run([{ action: "set.replace", target: "picked", value: " a, b,,a ,c" } as AguiAction, { action: "set.replace", target: "ids", value: "3|x|1|3", separator: "|" } as AguiAction]);
    await tick();
    expect(rt.get("picked")).toEqual(["a", "b", "c"]);
    expect(rt.get("ids")).toEqual([3, 1]);
    rt.run([{ action: "set.replace", target: "picked", value: { bind: "event.keys" } } as AguiAction], { keys: "" });
    await tick();
    expect(rt.get("picked")).toEqual([]);
  });
});

describe("solid engine: lists and objects from an event payload (same as the Rust runtime)", () => {
  const art3 = {
    state: {
      chosen: { type: "array", items: "string", initial: ["old"] },
      nums: { type: "array", items: "number", initial: [] },
      picked: { type: "set", items: "string", initial: [] },
      f: { type: "object", fields: { name: "string", size: "number" } },
      label: { type: "string", initial: "" },
      n: { type: "number", initial: 0 },
    },
  } as const;
  it("list.replace, set.replace from a list, state.set of a whole object, event.<obj>.<field>, length of a list", async () => {
    const rt = createAguiRuntime(art3 as never);
    rt.run(
      [
        { action: "list.replace", target: "chosen", value: { bind: "event.selected" } },
        { action: "list.replace", target: "nums", value: { bind: "event.ids" } },
        { action: "set.replace", target: "picked", value: { bind: "event.selected" } },
        { action: "state.set", target: "f", value: { bind: "event.file" } },
        { action: "state.set", target: "label", value: { bind: "event.file.name" } },
        { action: "state.set", target: "n", value: { fn: "length", args: [{ bind: "event.selected" }] } },
      ] as AguiAction[],
      { selected: ["a", "b", "a"], ids: [3, "7", 1], file: { name: "cv.pdf", size: "120", extra: true } },
    );
    await tick();
    expect(rt.get("chosen")).toEqual(["a", "b", "a"]);
    expect(rt.get("nums")).toEqual([3, 7, 1]);
    expect(rt.get("picked")).toEqual(["a", "b"]);
    expect(rt.get("f")).toEqual({ name: "cv.pdf", size: 120 });
    expect(rt.get("label")).toBe("cv.pdf");
    expect(rt.get("n")).toBe(3);
  });
});

describe("solid engine: nested state (same as the Rust runtime)", () => {
  const art4 = {
    state: {
      cols: { type: "array", items: { fields: { title: "string", links: { type: "array", items: { fields: { label: "string", href: "string" } } } } }, initial: [] },
      site: { type: "object", fields: { name: "string", owner: { type: "object", fields: { name: "string", age: "number" } }, tags: { type: "array", items: "string" } }, initial: { name: "Acme" } },
    },
  } as const;
  it("nested fields start empty, are read through dots, and appended rows are converted all the way down", async () => {
    const rt = createAguiRuntime(art4 as never);
    expect(rt.get("site")).toEqual({ name: "Acme", owner: { name: "", age: 0 }, tags: [] });
    expect(rt.value({ bind: "state.site.owner.age" })).toBe(0);
    rt.run([{ action: "list.append", target: "cols", value: { title: "Docs", links: [{ label: "API", href: "/api", extra: 1 }, { label: 5 }] } } as unknown as AguiAction]);
    await tick();
    expect(rt.get("cols")).toEqual([{ title: "Docs", links: [{ label: "API", href: "/api" }, { label: "5", href: "" }] }]);
  });
  it("a field inside a nested object is set and updated; the other fields stay", async () => {
    const rt = createAguiRuntime(art4 as never);
    rt.run([{ action: "state.set", target: "site.owner.name", value: "Ravi" } as AguiAction, { action: "state.update", target: "site.owner.age", op: "inc", by: 2 } as AguiAction]);
    await tick();
    expect(rt.get("site")).toEqual({ name: "Acme", owner: { name: "Ravi", age: 2 }, tags: [] });
  });
});

describe("solid engine: before, after, matches (same as the Rust runtime)", () => {
  it("dates compare as dates; a bad or empty date is false both ways; matches is the whole text", () => {
    const rt = createAguiRuntime({ state: {} } as never);
    const v = (fn: string, a: unknown, b: unknown) => rt.value({ fn, args: [a, b] });
    expect(v("before", "2026-12-22", "2027-01-01")).toBe(true);
    expect(v("after", "2026-12-22T10:00", "2026-12-22T09:59")).toBe(true);
    expect(v("before", "2026-12-22", "2026-12-22")).toBe(false);
    expect(v("before", "", "2027-01-01")).toBe(false);
    expect(v("after", "", "2027-01-01")).toBe(false);
    expect(v("before", "2026-02-30", "2027-01-01")).toBe(false);
    expect(v("matches", "ABC-1234", "[A-Z]{3}-\\d{4}")).toBe(true);
    expect(v("matches", "xABC-1234", "[A-Z]{3}-\\d{4}")).toBe(false);
    expect(v("matches", "", "\\d*")).toBe(true);
  });
});
