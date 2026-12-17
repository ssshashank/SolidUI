import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("Luna setup stays true", () => {
  it("the hash on the setup page is the hash of public/luna/manifest.json", () => {
    const actual = createHash("sha256").update(readFileSync(join(root, "public/luna/manifest.json"))).digest("hex");
    const shown = read("src/routes/luna/setup.tsx").match(/MANIFEST_SHA = "([0-9a-f]{64})"/)?.[1];
    expect(shown, "update MANIFEST_SHA in src/routes/luna/setup.tsx (shasum -a 256 public/luna/manifest.json)").toBe(actual);
  });

  it("every screen in luna/screens has a built artifact pinned to the solidui registry", () => {
    const screens = readdirSync(join(root, "luna/screens")).filter((f) => f.endsWith(".json"));
    expect(screens.length).toBeGreaterThan(0);
    for (const f of screens) {
      const art = JSON.parse(read(`src/luna/artifacts/${f.replace(/\.json$/, "")}.artifact.json`));
      expect(Object.keys(art.pins.registry), f).toContain("solidui");
      expect(art.contentHash, f).toBeTruthy();
    }
  });

  it("the manifest's components all have a solidUI adapter", () => {
    const manifest = JSON.parse(read("public/luna/manifest.json"));
    const adapters = read("src/luna/components.tsx");
    const mapped = manifest.implementations["web/solid"].components as Record<string, { import?: string }>;
    // drawn by hand in components.tsx, or described by a mapping with an import (the generic adapter, src/luna/mapped.tsx)
    for (const name of Object.keys(manifest.components)) {
      const byHand = new RegExp(`\\b${name}\\b`).test(adapters);
      expect(byHand || Boolean(mapped[name]?.import), `${name} has no adapter`).toBe(true);
    }
  });
});
