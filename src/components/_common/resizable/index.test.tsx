import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  type ResizableDirection,
} from "./index";

describe("<ResizablePanelGroup />", () => {
  it("renders panels with defaultSize, resizes via keyboard respecting minSize, and switches orientation without Solid diagnostics", () => {
    const layouts: number[][] = [];
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [direction, setDirection] = createSignal<ResizableDirection>("horizontal");

    const dispose = render(
      () => (
        <ResizablePanelGroup
          direction={direction()}
          onLayout={(sizes) => {
            layouts.push(sizes);
          }}
        >
          <ResizablePanel defaultSize={30} minSize={20} maxSize={70}>
            Sidebar
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={70} minSize={30}>
            Content
          </ResizablePanel>
        </ResizablePanelGroup>
      ),
      host
    );

    try {
      flush();

      const panels = host.querySelectorAll("[data-panel-id]") as NodeListOf<HTMLElement>;
      expect(panels).toHaveLength(2);
      expect(panels[0].style.flexBasis).toBe("30%");
      expect(panels[1].style.flexBasis).toBe("70%");

      const handle = host.querySelector('[role="separator"]') as HTMLElement;
      expect(handle).toBeTruthy();
      expect(handle.getAttribute("aria-orientation")).toBe("horizontal");

      // Nudge right by 10% (Shift+ArrowRight)
      handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }));
      flush();
      expect(panels[0].style.flexBasis).toBe("40%");
      expect(panels[1].style.flexBasis).toBe("60%");
      expect(layouts[layouts.length - 1]).toEqual([40, 60]);

      // Reset on Enter
      handle.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      flush();
      expect(panels[0].style.flexBasis).toBe("30%");
      expect(panels[1].style.flexBasis).toBe("70%");

      // Switch to vertical
      setDirection("vertical");
      flush();
      expect(handle.getAttribute("aria-orientation")).toBe("vertical");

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
