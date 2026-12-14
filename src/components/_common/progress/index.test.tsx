import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { Progress } from "./index";

describe("<Progress />", () => {
  it("renders determinate & indeterminate states, clamps values, and triggers zero Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [value, setValue] = createSignal(45);
    const [indeterminate, setIndeterminate] = createSignal(false);

    const dispose = render(
      () => (
        <Progress
          label="Uploading bundle"
          value={value()}
          max={100}
          showValue
          indeterminate={indeterminate()}
        />
      ),
      host
    );

    try {
      flush();

      const bar = host.querySelector('[role="progressbar"]') as HTMLElement;
      expect(bar).toBeTruthy();
      expect(bar.getAttribute("aria-valuenow")).toBe("45");
      expect(host.textContent).toContain("45%");

      // Clamps above max
      setValue(140);
      flush();
      expect(bar.getAttribute("aria-valuenow")).toBe("100");
      expect(host.textContent).toContain("100%");

      // Indeterminate mode removes aria-valuenow and adds animation class
      setIndeterminate(true);
      flush();
      expect(bar.getAttribute("aria-valuenow")).toBeNull();
      expect(bar.firstElementChild?.className).toContain("progress-indeterminate");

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
