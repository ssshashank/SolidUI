import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { Image } from "./index";

describe("<Image />", () => {
  it("renders figure with figcaption, handles load & zoom lightbox, and error fallback without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(
      () => (
        <Image
          src="/example.png"
          alt="Architecture preview"
          caption="Figure 1: Reactive component architecture."
          captionAlign="center"
          aspectRatio="16/9"
          zoomable
        />
      ),
      host
    );

    try {
      flush();

      const figure = host.querySelector("figure");
      const figcaption = host.querySelector("figcaption");
      const img = host.querySelector("img") as HTMLImageElement;

      expect(figure).toBeTruthy();
      expect(figcaption?.textContent).toBe("Figure 1: Reactive component architecture.");
      expect(figcaption?.className).toContain("text-center");
      expect(img).toBeTruthy();

      // Simulate image load
      img.dispatchEvent(new Event("load"));
      flush();
      expect(img.className).toContain("opacity-100");

      // Click zoomable frame to open lightbox
      const zoomTrigger = host.querySelector('[role="button"]') as HTMLElement;
      zoomTrigger.click();
      flush();

      const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialog).toBeTruthy();
      expect(dialog.textContent).toContain("Figure 1: Reactive component architecture.");

      // Escape closes lightbox
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      flush();
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();

      // Simulate image error -> renders fallback
      img.dispatchEvent(new Event("error"));
      flush();
      expect(host.textContent).toContain("Architecture preview");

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
});
