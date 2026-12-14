import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { InitialsAvatar } from "./index";

describe("<InitialsAvatar />", () => {
  it("computes deterministic initials and hex colors reactively without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [name, setName] = createSignal("John Doe");

    const dispose = render(
      () => <InitialsAvatar name={name()} showName showHex />,
      host
    );

    try {
      flush();

      const badge = host.querySelector("button") as HTMLButtonElement;
      expect(badge.textContent?.trim()).toBe("JD");
      const firstBg = badge.style.backgroundColor;
      expect(firstBg).toBeTruthy();

      setName("Solid UI");
      flush();

      expect(badge.textContent?.trim()).toBe("SU");
      expect(host.textContent).toContain("Solid UI");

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
