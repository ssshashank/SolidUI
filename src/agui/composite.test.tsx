import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import gallery from "./gallery.json";
import { AguiRenderer } from "./AguiRenderer";
import type { AguiArtifact } from "./types";

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("Sidebar (a composite: the artifact holds Card, Stack, Heading and Button, never Sidebar)", () => {
  const item = gallery.items.find((i) => i.name === "Sidebar")!;
  const art = item.artifact as unknown as AguiArtifact;

  it("expands into primitives only", () => {
    const names = art.nodes.map((n) => n.name);
    expect(names).not.toContain("Sidebar");
    expect(names).not.toContain("SidebarItem");
    expect(names).not.toContain("SidebarSection");
  });

  it("pressing a row selects it: the row turns active and the page text follows", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => <AguiRenderer artifact={art} />, host);
    flush();
    const buttons = () => [...host.querySelectorAll("button")];
    const find = (t: string) => buttons().find((b) => b.textContent?.trim() === t)!;
    expect(host.textContent).toContain("Showing: home");
    const before = { home: find("Home").className, reports: find("Reports").className };
    expect(before.home).not.toBe(before.reports);
    find("Reports").click();
    await tick(); flush(); await tick();
    expect(host.textContent).toContain("Showing: reports");
    expect(find("Reports").className).toBe(before.home);
    expect(find("Home").className).toBe(before.reports);
    expect(host.textContent).toContain("Main");
    expect(host.textContent).toContain("Account");
    dispose();
    host.remove();
  });
});
