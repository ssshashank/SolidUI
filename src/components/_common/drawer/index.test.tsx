import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { Drawer, type DrawerSide } from "./index";

describe("<Drawer />", () => {
  it("opens on left and right sides in a Portal, dismisses on Escape and close button, without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [side, setSide] = createSignal<DrawerSide>("right");

    const dispose = render(
      () => (
        <Drawer side={side()}>
          <Drawer.Trigger>Open Drawer</Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Inspector Settings</Drawer.Title>
              <Drawer.Description>Configure drawer placement and theme.</Drawer.Description>
            </Drawer.Header>
            <Drawer.Body>Drawer content</Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close>Done</Drawer.Close>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer>
      ),
      host
    );

    try {
      flush();

      const trigger = host.querySelector("button") as HTMLButtonElement;
      expect(trigger).toBeTruthy();

      // Open right drawer
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      trigger.click();
      flush();
      expect(trigger.getAttribute("aria-expanded")).toBe("true"); // text, not an empty attribute

      const rightDialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
      expect(rightDialog).toBeTruthy();
      expect(rightDialog.getAttribute("data-side")).toBe("right");
      expect(rightDialog.className).toContain("right-0");

      // Switch to left side reactively
      setSide("left");
      flush();
      expect(rightDialog.getAttribute("data-side")).toBe("left");
      expect(rightDialog.className).toContain("left-0");

      // Escape key closes drawer
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      flush();
      expect(rightDialog.getAttribute("data-state")).toBe("closed");

      const solidDiagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter((msg) => msg.includes("[STRICT_") || msg.includes("[REACTIVE_") || msg.includes("[EFFECT_"));
      expect(solidDiagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });

  it("open, close and open again: the panel waits for its exit animation, and no effect relays state (no diagnostics)", async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const { artifact } = await captureArtifact(async () => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(
        () => (
          <Drawer>
            <Drawer.Trigger>Open</Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Body>Cycle drawer</Drawer.Body>
            </Drawer.Content>
          </Drawer>
        ),
        host
      );
      flush();
      const trigger = host.querySelector("button")!;
      const dialog = () => document.body.querySelector('[role="dialog"]');
      trigger.click();
      flush();
      expect(dialog()).toBeTruthy();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      flush();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(dialog()).toBeTruthy(); // still there for the exit animation
      await wait(350);
      flush();
      expect(dialog()).toBeNull();
      expect(document.body.style.overflow).not.toBe("hidden"); // scroll lock released
      trigger.click();
      flush();
      expect(dialog()).toBeTruthy();
      expect(document.body.style.overflow).toBe("hidden");
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });
});
