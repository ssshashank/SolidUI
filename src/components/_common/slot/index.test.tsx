import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Slot } from "./index";

describe("<Slot />", () => {
  it("forwards classes, attributes, refs, and click handlers onto the child element without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [slotClicks, setSlotClicks] = createSignal(0);
      const [childClicks, setChildClicks] = createSignal(0);
      const [active, setActive] = createSignal(false);
      let refNode: HTMLElement | undefined;

      const dispose = render(
        () => (
          <Slot
            class={active() ? "bg-primary-600 text-white" : "bg-bg-surface-2"}
            data-slot-forwarded="yes"
            ref={(el) => {
              refNode = el;
            }}
            onClick={() => {
              setSlotClicks((c) => c + 1);
              setActive(true);
            }}
          >
            <button
              type="button"
              class="px-3 py-1.5"
              onClick={() => setChildClicks((c) => c + 1)}
            >
              Merged ({slotClicks()}/{childClicks()})
            </button>
          </Slot>
        ),
        host
      );
      flush();

      const btn = host.querySelector("button");
      expect(btn).not.toBeNull();
      expect(refNode).toBe(btn);
      expect(btn!.getAttribute("data-slot-forwarded")).toBe("yes");
      expect(btn!.className).toContain("px-3");
      expect(btn!.className).toContain("bg-bg-surface-2");

      btn!.click();
      flush();

      expect(slotClicks()).toBe(1);
      expect(childClicks()).toBe(1);
      expect(btn!.className).toContain("bg-primary-600");
      expect(btn!.textContent).toBe("Merged (1/1)");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
