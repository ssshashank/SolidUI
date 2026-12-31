import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("AGUI setup stays true", () => {
  it("the hash on the setup page is the hash of public/agui/manifest.json", () => {
    const actual = createHash("sha256").update(readFileSync(join(root, "public/agui/manifest.json"))).digest("hex");
    const shown = read("src/routes/agui/setup.tsx").match(/MANIFEST_SHA = "([0-9a-f]{64})"/)?.[1];
    expect(shown, "update MANIFEST_SHA in src/routes/agui/setup.tsx (shasum -a 256 public/agui/manifest.json)").toBe(actual);
  });

  it("every screen in agui/screens has a built artifact pinned to the solidui registry", () => {
    const screens = readdirSync(join(root, "agui/screens")).filter((f) => f.endsWith(".json"));
    expect(screens.length).toBeGreaterThan(0);
    for (const f of screens) {
      const art = JSON.parse(read(`src/agui/artifacts/${f.replace(/\.json$/, "")}.artifact.json`));
      expect(Object.keys(art.pins.registry), f).toContain("solidui");
      expect(art.contentHash, f).toBeTruthy();
    }
  });

  it("the manifest's components all have a solidUI adapter", () => {
    const manifest = JSON.parse(read("public/agui/manifest.json"));
    const adapters = ["components-basic", "components-forms", "components-overlays", "components-core", "components-extra", "components-landing"].map((f) => read(`src/agui/${f}.tsx`)).join("\n");
    const mapped = manifest.implementations["web/solid"].components as Record<string, { import?: string }>;
    // drawn by hand in components.tsx, or described by a mapping with an import (the generic adapter, src/agui/mapped.tsx)
    for (const name of Object.keys(manifest.components)) {
      if (manifest.components[name].template) continue; // a composite is expanded by the compiler, it has no adapter
      const byHand = new RegExp(`\\b${name}\\b`).test(adapters);
      expect(byHand || Boolean(mapped[name]?.import), `${name} has no adapter`).toBe(true);
    }
  });
});
