// The Solid engine (AguiRenderer + runtime.ts) runs `each`, item bindings and resources the same way as the Rust runtime:
// the list demos (compiled in lists.json, with their fake answers) are mounted here on the Solid engine instead of WasmAgui.
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import lists from "./lists.json";
import stackEach from "./fixtures/solidui-stack-each.artifact.json";
import mutDoc from "./fixtures/solidui-mutations.artifact.json";
import { AguiRenderer } from "./AguiRenderer";
import { createAguiRuntime, mergeRows } from "./runtime";
import type { AguiArtifact } from "./types";

type Mocks = Record<string, { delayMs?: number; body: unknown }>;
const demo = (name: string) => lists.items.find((d) => d.name.startsWith(name))!.artifact as unknown as AguiArtifact;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** answers from the demo table (or `extra`), after `delay` ms; records every url asked for */
const fakeFetch = (extra: Mocks = {}, delay = 5) => {
  const asked: string[] = [];
  const all = { ...(lists.mocks as Mocks), ...extra };
  const f = ((url: string) => {
    asked.push(url);
    const m = all[url];
    return wait(m?.delayMs ?? delay).then(() =>
      m ? new Response(typeof m.body === "string" ? m.body : JSON.stringify(m.body), { status: 200 }) : new Response("nope", { status: 404 }),
    );
  }) as unknown as typeof fetch;
  return { f, asked };
};
const fast = (ms = 5): Mocks => Object.fromEntries(Object.entries(lists.mocks as Mocks).map(([u, m]) => [u, { ...m, delayMs: ms }]));
const mount = (art: unknown, f?: typeof fetch) => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(() => <AguiRenderer artifact={art as AguiArtifact} fetch={f} />, host);
  flush();
  return { host, dispose: () => (dispose(), host.remove()) };
};
const text = (h: HTMLElement) => h.textContent ?? "";
const button = (h: HTMLElement, label: string) => [...h.querySelectorAll("button")].find((b) => b.textContent?.trim() === label) as HTMLButtonElement;
const click = (el: Element) => {
  (el as HTMLElement).click();
  flush();
};
const type = (el: HTMLInputElement, v: string) => {
  el.value = v;
  el.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
};
const settle = async (ms = 30) => {
  await wait(ms);
  flush();
};

describe("Solid engine: each and item bindings", () => {
  it("Todo list: a row per item, item fields bound, list.set / list.remove by index, append and clear", () => {
    const { host, dispose } = mount(demo("Todo"));
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(text(host)).toContain("Write the spec");
    expect(text(host)).toContain("Ship the runtime");
    expect(boxes().map((b) => b.checked)).toEqual([true, false]);
    expect(text(host)).toContain("2 items");
    click(boxes()[1]); // list.set index = this row's index
    expect(boxes().map((b) => b.checked)).toEqual([true, true]);
    click([...host.querySelectorAll("button")].filter((b) => b.textContent?.trim() === "Remove")[0]); // removes row 0
    expect(text(host)).not.toContain("Write the spec");
    expect(boxes().map((b) => b.checked)).toEqual([true]);
    type(host.querySelector("input:not([type=checkbox])") as HTMLInputElement, "Write tests");
    click(button(host, "Add"));
    expect(text(host)).toContain("Write tests");
    expect(boxes().map((b) => b.checked)).toEqual([true, false]);
    expect(text(host)).toContain("2 items");
    click(button(host, "Clear all"));
    expect(boxes().length).toBe(0);
    expect(text(host)).toContain("Nothing to do.");
    dispose();
  });

  it("Tags: plain string items, the item and index bindings, rows shift after remove", () => {
    const { host, dispose } = mount(demo("Tags"));
    expect(text(host)).toContain("0: design");
    expect(text(host)).toContain("1: code");
    type(host.querySelector("input") as HTMLInputElement, "ux");
    click(button(host, "Add tag"));
    expect(text(host)).toContain("2: ux");
    click(button(host, "Remove first"));
    expect(text(host)).toContain("0: code");
    expect(text(host)).toContain("1: ux");
    expect(text(host)).not.toContain("design");
    dispose();
  });

  it("Selection: item value in an expression (has) and in an action (set.toggle)", () => {
    const { host, dispose } = mount(demo("Selection"));
    const boxes = () => [...host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(boxes().map((b) => b.checked)).toEqual([false, true, false]);
    click(boxes()[0]);
    expect(boxes().map((b) => b.checked)).toEqual([true, true, false]);
    expect(text(host)).toContain("2 picked");
    click(button(host, "Add Mango"));
    expect(boxes().length).toBe(4);
    expect(text(host)).toContain("Mango");
    dispose();
  });

  it("a Stack per item inside an each: layers per row, the badge bound to the row's field", () => {
    const { host, dispose } = mount(stackEach);
    const rows = [...host.querySelectorAll<HTMLElement>(".agui-layers")].filter((s) => s.dataset.align === "topLeft");
    expect(rows.map((r) => r.textContent)).toEqual(["Plan APopular", "Plan BCheap"]);
    expect(rows[0].children.length).toBe(2);
    dispose();
  });
});

describe("Solid engine: resources", () => {
  it("Prices: loading is true on the first frame, then the rows arrive and loading goes false; Reload asks again", async () => {
    const { f, asked } = fakeFetch(fast(10));
    const { host, dispose } = mount(demo("Prices"), f);
    expect(text(host)).toContain("Loading prices...");
    expect(button(host, "Reload").disabled).toBe(true);
    await settle(40);
    expect(text(host)).not.toContain("Loading prices...");
    expect(text(host)).toContain("Tea");
    expect(text(host)).toContain("₹340");
    expect(asked).toEqual(["https://api.example.com/prices"]);
    click(button(host, "Reload"));
    expect(text(host)).toContain("Loading prices...");
    await settle(40);
    expect(asked.length).toBe(2);
    expect(text(host)).toContain("Cocoa");
    dispose();
  });

  it("Filter by role: the {role} placeholder is filled from state when refetch runs", async () => {
    const { f, asked } = fakeFetch(fast(5));
    const rt = createAguiRuntime(demo("Filter") as AguiArtifact, { fetch: f });
    await settle(30);
    expect(asked).toEqual(["https://api.example.com/users?role=admin"]);
    expect((rt.get("users") as { name: string }[]).map((u) => u.name)).toEqual(["Asha", "Dev"]);
    rt.run([{ action: "state.set", target: "role", value: "guest" }, { action: "resource.refetch", resource: "users" }]);
    await settle(30);
    expect(asked[1]).toBe("https://api.example.com/users?role=guest");
    expect((rt.get("users") as { name: string }[]).map((u) => u.name)).toEqual(["Sam"]);
    // text in a url is percent-encoded like the Rust runtime (everything but A-Z a-z 0-9 - . _ ~)
    rt.run([{ action: "state.set", target: "role", value: "a b&c/(x)!" }, { action: "resource.refetch", resource: "users" }]);
    expect(asked[2]).toBe("https://api.example.com/users?role=a%20b%26c%2F%28x%29%21");
    rt.dispose();
  });

  it("Weather: one answer fills several states through `fields` (a nested path too)", async () => {
    const { f } = fakeFetch(fast(5));
    const { host, dispose } = mount(demo("Weather"), f);
    expect(text(host)).toContain("Loading...");
    await settle(30);
    expect([...host.querySelectorAll("h3")].map((h) => h.textContent)).toContain("Pune");
    expect(text(host)).toContain("31 °C");
    dispose();
  });

  it("a wrong answer writes nothing and shows the error; a failed request shows it too", async () => {
    const bad = { "https://api.example.com/prices": { delayMs: 5, body: { items: [{ name: "Tea", price: "cheap" }] } } };
    const r1 = createAguiRuntime(demo("Prices") as AguiArtifact, { fetch: fakeFetch(bad).f });
    await settle(30);
    expect(r1.get("err")).toBe("item 0: 'price': expected a number, got a string");
    expect(r1.get("prices")).toEqual([]);
    expect(r1.get("busy")).toBe(false);
    const r2 = createAguiRuntime(demo("Prices") as AguiArtifact, { fetch: fakeFetch({ "https://api.example.com/prices": { body: "not json at all" } }).f });
    await settle(30);
    expect(r2.get("err")).toBe("response is not JSON");
    const notFound = (() => wait(5).then(() => new Response("nope", { status: 404 }))) as unknown as typeof fetch;
    const r3 = createAguiRuntime(demo("Prices") as AguiArtifact, { fetch: notFound });
    await settle(30);
    expect(r3.get("err")).toBe("request failed: 404");
    expect(r3.get("busy")).toBe(false);
    const r4 = createAguiRuntime(demo("Weather") as AguiArtifact, { fetch: fakeFetch({ "https://api.example.com/weather": { delayMs: 5, body: { city: "Pune" } } }).f });
    await settle(30);
    expect(r4.get("err")).toBe("temp: 'main.tempC' not found in response");
    expect(r4.get("city")).toBe("-"); // all or nothing
    for (const r of [r1, r2, r3, r4]) r.dispose();
  });

  it("only the latest request counts, and nothing is written after dispose", async () => {
    let n = 0;
    const slowThenFast = ((url: string) => {
      const mine = ++n;
      return wait(mine === 1 ? 60 : 5).then(() => new Response(JSON.stringify({ items: [{ name: mine === 1 ? "OLD" : "NEW", price: 1 }] })));
    }) as unknown as typeof fetch;
    const rt = createAguiRuntime(demo("Prices") as AguiArtifact, { fetch: slowThenFast });
    rt.run([{ action: "resource.refetch", resource: "prices" }]);
    await settle(100);
    expect((rt.get("prices") as { name: string }[])[0].name).toBe("NEW");
    const rt2 = createAguiRuntime(demo("Prices") as AguiArtifact, { fetch: fakeFetch(fast(20)).f });
    rt2.dispose();
    await settle(50);
    expect(rt2.get("prices")).toEqual([]);
  });

  it("only https urls are fetched; auto: false waits for a refetch", async () => {
    const { f, asked } = fakeFetch();
    const art = { state: { v: { type: "string", initial: "" }, err: { type: "string", initial: "" } }, resources: { r: { url: "http://x.example.com/a", into: "v", error: "err" } } };
    const rt = createAguiRuntime(art as unknown as AguiArtifact, { fetch: f });
    await settle(10);
    expect(asked).toEqual([]);
    expect(rt.get("err")).toBe("only https URLs are fetched");
    const lazy = { ...art, resources: { r: { url: "https://api.example.com/weather", fields: { v: "city" }, auto: false } } };
    const rt2 = createAguiRuntime(lazy as unknown as AguiArtifact, { fetch: fakeFetch(fast(5)).f });
    await settle(20);
    expect(rt2.get("v")).toBe("");
    rt2.run([{ action: "resource.refetch", resource: "r" }]);
    await settle(30);
    expect(rt2.get("v")).toBe("Pune");
  });

  it("mergeBy keeps what the user added, changed or removed while the answer was loading", async () => {
    const answer = { delayMs: 30, body: { rows: [{ id: 1, t: "one" }, { id: 2, t: "two" }, { id: 3, t: "three" }] } };
    const art = {
      state: { rows: { type: "array", items: { fields: { id: "number", t: "string" } }, initial: [{ id: 1, t: "one" }, { id: 2, t: "two" }, { id: 3, t: "three" }] } },
      resources: { r: { url: "https://m.example.com/rows", into: "rows", path: "rows", mergeBy: "id" } },
    };
    const rt = createAguiRuntime(art as unknown as AguiArtifact, { fetch: fakeFetch({ "https://m.example.com/rows": answer }).f });
    rt.run([
      { action: "list.set", target: "rows", where: { id: 1 }, field: "t", value: "ONE (edited)" },
      { action: "list.remove", target: "rows", where: { id: 2 } },
      { action: "list.append", target: "rows", value: { id: 9, t: "mine" } },
    ]);
    await settle(60);
    expect(rt.get("rows")).toEqual([{ id: 1, t: "ONE (edited)" }, { id: 3, t: "three" }, { id: 9, t: "mine" }]);
    expect(mergeRows("id", [{ id: 1, t: "a" }], [], [{ id: 1, t: "b" }])).toEqual([{ id: 1, t: "a" }]); // same key in the answer wins over an add
  });
});

describe("Solid engine: mutations", () => {
  type Call = { url: string; init: RequestInit };
  /** answers every request with `status` and `body` after `delay` ms; records each call */
  const server = (status: number, body: string, delay = 5) => {
    const calls: Call[] = [];
    const f = ((url: string, init: RequestInit) => {
      calls.push({ url, init });
      return wait(delay).then(() => new Response(status === 204 ? null : body, { status }));
    }) as unknown as typeof fetch;
    return { f, calls };
  };
  const art = mutDoc as unknown as AguiArtifact;

  it("Save: POST with the JSON body from state and literals, loading while it runs, the answer into state, then `then` runs", async () => {
    const { f, calls } = server(200, JSON.stringify({ order: { id: "o-7" } }), 20);
    const { host, dispose } = mount(art, f);
    click(button(host, "Save"));
    await settle(1);
    expect(text(host)).toContain("SAVING");
    expect(button(host, "Save").disabled).toBe(true);
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe("https://api.example.com/orders/Asha");
    expect(calls[0].init.method).toBe("POST");
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ name: "Asha", qty: 3, source: "web" });
    expect((calls[0].init.headers as Record<string, string>)["content-type"]).toBe("application/json");
    expect(calls[0].init.credentials).toBe("omit");
    await settle(40);
    expect(text(host)).not.toContain("SAVING");
    expect(text(host)).toContain("SAVED:o-7");
    expect(text(host)).toContain("ROW:o-7/Asha"); // `then` sees the answer written before it
    expect(text(host)).not.toContain("ERR:");
    dispose();
  });

  it("a double click sends one request; a new one goes once the first has answered", async () => {
    const { f, calls } = server(200, JSON.stringify({ order: { id: "x" } }), 20);
    const rt = createAguiRuntime(art, { fetch: f });
    rt.run([{ action: "mutation.run", mutation: "save" }]);
    rt.run([{ action: "mutation.run", mutation: "save" }]);
    await settle(1);
    expect(calls.length).toBe(1);
    await settle(40);
    rt.run([{ action: "mutation.run", mutation: "save" }]);
    await settle(1);
    expect(calls.length).toBe(2);
    rt.dispose();
  });

  it("a failure shows the server's message (JSON message or error, else the text, else the status) and skips `then`", async () => {
    for (const [status, body, want] of [
      [422, JSON.stringify({ message: "Name taken" }), "Name taken"],
      [400, JSON.stringify({ error: "Bad qty" }), "Bad qty"],
      [500, "Server on fire", "Server on fire"],
      [503, "", "HTTP 503"],
    ] as const) {
      const rt = createAguiRuntime(art, { fetch: server(status, body).f });
      rt.run([{ action: "mutation.run", mutation: "save" }]);
      await settle(30);
      expect(rt.get("err")).toBe(want);
      expect(rt.get("saving")).toBe(false);
      expect(rt.get("done")).toBe(false);
      expect(rt.get("orders")).toEqual([]);
      rt.dispose();
    }
  });

  it("an answer without the expected field is an error, writes nothing and skips `then`", async () => {
    const rt = createAguiRuntime(art, { fetch: server(200, JSON.stringify({ ok: true })).f });
    rt.run([{ action: "mutation.run", mutation: "save" }]);
    await settle(30);
    expect(rt.get("err")).toBe("'order.id' not found in response");
    expect(rt.get("savedId")).toBe("");
    expect(rt.get("done")).toBe(false);
  });

  it("DELETE with no body sends no content type; confirm can cancel it; credentials only when asked", async () => {
    const { f, calls } = server(204, "");
    const asked: string[] = [];
    const no = createAguiRuntime(art, { fetch: f, confirm: (m, u) => (asked.push(m + " " + u), false) });
    no.run([{ action: "mutation.run", mutation: "wipe" }]);
    await settle(20);
    expect(asked).toEqual(["DELETE https://api.example.com/orders"]);
    expect(calls.length).toBe(0);
    expect(no.get("err")).toBe("cancelled");
    const yes = createAguiRuntime(art, { fetch: f, confirm: () => Promise.resolve(true), credentials: true });
    yes.run([{ action: "list.append", target: "orders", value: { id: "1", name: "a" } }, { action: "mutation.run", mutation: "wipe" }]);
    await settle(30);
    expect(calls.length).toBe(1);
    expect(calls[0].init.method).toBe("DELETE");
    expect(calls[0].init.body).toBeUndefined();
    expect(calls[0].init.headers).toBeUndefined();
    expect(calls[0].init.credentials).toBe("include");
    expect(yes.get("orders")).toEqual([]); // then: list.clear
    expect(yes.get("err")).toBe("");
  });

  it("only https urls are sent", async () => {
    const { f, calls } = server(200, "{}");
    const plain = { ...art, mutations: { save: { ...art.mutations!.save, url: "http://api.example.com/x" } } };
    const rt = createAguiRuntime(plain as AguiArtifact, { fetch: f });
    rt.run([{ action: "mutation.run", mutation: "save" }]);
    await settle(10);
    expect(calls.length).toBe(0);
    expect(rt.get("err")).toBe("only https URLs are fetched");
  });
});
