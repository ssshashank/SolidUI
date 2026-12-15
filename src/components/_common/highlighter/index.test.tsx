import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Highlighter } from "./index";

describe("<Highlighter />", () => {
  it("renders floating toolbar controls, tooltips, font/size/alignment, and Ask AI without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onAskAi = vi.fn();

      const dispose = render(
        () => (
          <Highlighter
            alwaysShowToolbar
            initialHtml='Kree8 is led by a <mark style="background-color:rgba(59,130,246,0.18);color:#2563eb;border-radius:4px;padding:1px 4px">passionate team Satya,</mark> a brand strategist.'
            onAskAi={onAskAi}
          />
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("passionate team Satya,");

      // Hover Bold to show shortcut tooltip
      const boldBtn = host.querySelector('button[aria-label="Bold: ⌘ + B"]') as HTMLButtonElement;
      boldBtn.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
      flush();
      expect(host.querySelector('[role="tooltip"]')?.textContent).toBe("Bold: ⌘ + B");

      // Alignment toggle
      const centerBtn = host.querySelector('button[aria-label="Align center"]') as HTMLButtonElement;
      centerBtn.click();
      flush();
      expect(centerBtn.getAttribute("aria-pressed")).toBe("true");

      // Font size dropdown
      const sizeBtn = host.querySelector('button[aria-label="Font size"]') as HTMLButtonElement;
      sizeBtn.click();
      flush();
      const size18 = Array.from(host.querySelectorAll('[role="menuitem"]')).find((b) =>
        b.textContent?.includes("18px")
      ) as HTMLButtonElement;
      size18.click();
      flush();
      expect(sizeBtn.textContent).toContain("18px");

      // Ask AI button
      const askBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Ask AI")
      ) as HTMLButtonElement;
      askBtn.click();
      expect(onAskAi).toHaveBeenCalledTimes(1);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
