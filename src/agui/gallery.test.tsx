import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import gallery from "./gallery.json";
import manifest from "../../public/agui/manifest.json";
import { AguiRenderer } from "./AguiRenderer";
import type { AguiArtifact } from "./types";

describe("agui gallery (/agui)", () => {
  it("has one example for every component in the published manifest, and no others", () => {
    expect(gallery.items.map((i) => i.name).sort()).toEqual(Object.keys(manifest.components).sort());
  });

  it("each example renders a non-empty preview with no unsupported-component placeholder", () => {
    for (const item of gallery.items) {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(() => <AguiRenderer artifact={item.artifact as unknown as AguiArtifact} />, host);
      flush();
      expect(host.innerHTML.length, item.name).toBeGreaterThan(20);
      expect(host.textContent, item.name).not.toMatch(/not implemented|unsupported|unknown component/i);
      dispose();
      host.remove();
    }
  });

  it("the Code shown is the document the artifact was compiled from", () => {
    for (const item of gallery.items) {
      const doc = JSON.parse(item.code);
      expect(doc.specVersion, item.name).toBe("1");
      // every component name used in the code appears in the compiled artifact, and vice versa
      const used = new Set<string>();
      const walk = (n: { kind?: string; name?: string; children?: unknown[] }) => {
        if (n.kind === "component" && n.name) used.add(n.name);
        (n.children ?? []).forEach((c) => walk(c as never));
      };
      walk(doc.root);
      const compiled = new Set((item.artifact as { nodes: { name?: string }[] }).nodes.filter((n) => n.name).map((n) => n.name));
      // a composite in the code is replaced by what it expands to, so it is not in the artifact
      const composites = new Set(Object.entries(manifest.components as Record<string, { template?: unknown }>).filter(([, c]) => c.template).map(([n]) => n));
      // a Box (the language's layout macro) becomes plain elements, so it is not in the artifact either
      composites.add("Box");
      for (const n of [...compiled]) if (n && n === n.toLowerCase()) compiled.delete(n);
      const direct = new Set([...used].filter((n) => !composites.has(n)));
      if (direct.size === used.size) expect(used, item.name).toEqual(compiled);
      else {
        for (const n of direct) expect(compiled.has(n), `${item.name}: ${n}`).toBe(true);
        for (const n of composites) expect(compiled.has(n), `${item.name}: ${n} must be expanded`).toBe(false);
      }
    }
  });
});
