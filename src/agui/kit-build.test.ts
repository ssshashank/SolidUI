import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BASIC } from "./components-basic";
import { CORE } from "./components-core";
import { EXTRA } from "./components-extra";
import { FORMS } from "./components-forms";
import { LANDING } from "./components-landing";
import { OVERLAYS } from "./components-overlays";
import { HAND_FILES, handDeps, lazyImport } from "./kit-build";

// The AGUI kit bundle finds the hand-written components and the library modules each one draws with by reading the files as text
// (kit-build.ts). These tests hold that reading to the real tables, so a component the reading misses fails here, not in a browser.
const here = path.dirname(new URL(import.meta.url).pathname);
const tables: Record<string, Record<string, unknown>> = { basic: BASIC, forms: FORMS, overlays: OVERLAYS, core: CORE, extra: EXTRA, landing: LANDING };
const read = (file: string) => fs.readFileSync(path.join(here, file), "utf8");

describe("the AGUI kit's index of hand-written components", () => {
  for (const [file, part] of HAND_FILES) {
    it(`finds every component of ${file}, and nothing else`, () => {
      expect(Object.keys(handDeps(read(file))).sort()).toEqual(Object.keys(tables[part]).sort());
    });
    it(`names only library modules that exist (${file})`, () => {
      for (const [name, mods] of Object.entries(handDeps(read(file))))
        for (const d of mods) expect(["index.tsx", "index.ts"].some((f) => fs.existsSync(path.join(here, "../components/_common", d, f))), `${name}: ${d}`).toBe(true);
    });
  }

  it("lists the modules a component draws with, also through a helper function", () => {
    expect(handDeps(read("components-forms.tsx")).DatePicker).toContain("datePicker");
    expect(handDeps(read("components-basic.tsx")).Footer).toContain("footer");
    const extra = handDeps(read("components-extra.tsx"));
    expect(extra.Kanban).toEqual(["kanban"]);
  });

  it("makes only component imports lazy: a hook or a function keeps its module loaded with the file", () => {
    expect(lazyImport(undefined, "Kanban, type KanbanCard")).toEqual([{ local: "Kanban", name: "Kanban" }]);
    expect(lazyImport("Tooltip", undefined)).toEqual([{ local: "Tooltip", name: "default" }]);
    expect(lazyImport(undefined, "Tabs, TabsList, useTabs")).toBeNull();
    expect(lazyImport(undefined, "createSooner, type SoonerPosition")).toBeNull();
    // drawn through its parts (<Modal.Root>): a lazy stand-in has no parts, so the import stays
    expect(lazyImport(undefined, "Modal", "<Modal.Root open>")).toBeNull();
    expect(lazyImport(undefined, "Modal", "<Modal open />")).toEqual([{ local: "Modal", name: "Modal" }]);
  });
});
