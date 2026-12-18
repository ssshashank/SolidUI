import { describe, expect, it } from "vitest";
import lists from "./lists.json";

describe("agui list demos", () => {
  const nodes = (a: unknown) => (a as { nodes: { kind: string }[] }).nodes;
  it("has compiled demos that use each and resources", () => {
    expect(lists.items.length).toBeGreaterThanOrEqual(4);
    expect(lists.items.some((d) => nodes(d.artifact).some((n) => n.kind === "each"))).toBe(true);
    expect(lists.items.filter((d) => JSON.parse(d.code).resources).length).toBeGreaterThanOrEqual(2);
  });
  it("every resource url has a fake answer, so the page works offline", () => {
    for (const d of lists.items) {
      const res = JSON.parse(d.code).resources ?? {};
      for (const r of Object.values(res) as { url: string }[]) {
        // a url with {state} placeholders needs an answer for at least one value of each placeholder
        const pattern = new RegExp("^" + r.url.replace(/[.?]/g, "\\$&").replace(/\{\w+\}/g, "[^&]+") + "$");
        expect(Object.keys(lists.mocks).some((k) => pattern.test(k)), r.url).toBe(true);
      }
    }
  });
});
