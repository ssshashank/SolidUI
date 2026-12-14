import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { MotionPlayground } from "./MotionPlayground";

describe("<MotionPlayground />", () => {
  it("renders spring, cubic-bezier, stagger, and directive playgrounds without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(() => <MotionPlayground />, host);

    try {
      flush();

      expect(host.textContent).toContain("Spring Animations");
      expect(host.textContent).toContain("Cubic-Bezier & Easing Curves");
      expect(host.textContent).toContain("Staggered List & Delay");
      expect(host.textContent).toContain("solidUI Motion Directives");

      // Click Replay buttons to ensure animate() calls don't throw or emit Solid diagnostics
      const replayBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Replay")
      ) as HTMLButtonElement;
      replayBtn.click();
      flush();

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
