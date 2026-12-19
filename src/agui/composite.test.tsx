import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import gallery from "./gallery.json";
import { AguiRenderer } from "./AguiRenderer";
import type { AguiArtifact } from "./types";

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("Sidebar: an icon rail and a panel, driven by a state", () => {
  const art = gallery.items.find((i) => i.name === "Sidebar")!.artifact as unknown as AguiArtifact;

  it("shows the first panel, and pressing a rail icon swaps the panel and the highlight", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => <AguiRenderer artifact={art} />, host);
    flush();
    const rail = () => [...host.querySelectorAll("aside > div:first-child ul > li")] as HTMLElement[];
    expect(rail().length).toBe(3);
    expect(host.textContent).toContain("api-gateway");
    expect(host.textContent).not.toContain("No images yet");
    const first = rail()[0].className;
    expect(first).toContain("bg-primary-subtle-bg");
    expect(rail()[1].className).not.toContain("bg-primary-subtle-bg");
    rail()[1].click();
    await tick(); flush(); await tick();
    expect(host.textContent).toContain("No images yet");
    expect(host.textContent).not.toContain("api-gateway");
    expect(rail()[1].className).toContain("bg-primary-subtle-bg");
    expect(rail()[0].className).not.toContain("bg-primary-subtle-bg");
    dispose();
    host.remove();
  });
});
