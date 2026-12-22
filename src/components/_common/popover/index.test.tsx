import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "./index";

describe("<Popover />", () => {
  it("renders content in a Portal positioned with fixed coordinates and zero Solid 2.0 diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const dispose = render(
        () => (
          <Popover>
            <PopoverTrigger>Open Popover</PopoverTrigger>
            <PopoverContent>Floating Popover Content</PopoverContent>
          </Popover>
        ),
        host
      );
      flush();

      const trigger = host.querySelector("button");
      expect(trigger).not.toBeNull();
      expect(trigger!.getAttribute("aria-expanded")).toBe("false");
      trigger!.click();
      flush();
      expect(trigger!.getAttribute("aria-expanded")).toBe("true"); // text, not an empty attribute

      const portalContent = Array.from(document.body.children).find((el) =>
        el.textContent?.includes("Floating Popover Content")
      ) as HTMLElement | undefined;

      expect(portalContent).toBeDefined();
      expect(portalContent!.parentElement).toBe(document.body);
      expect(portalContent!.style.position).toBe("fixed");
      expect(portalContent!.style.zIndex).toBe("9999");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });

  it("open, close and open again: the content waits for its exit animation, and no effect relays state (no diagnostics)", async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const { artifact } = await captureArtifact(async () => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(
        () => (
          <Popover>
            <PopoverTrigger>Info</PopoverTrigger>
            <PopoverContent>Cycle body</PopoverContent>
          </Popover>
        ),
        host
      );
      flush();
      const trigger = host.querySelector("button")!;
      const shown = () => document.body.textContent!.includes("Cycle body");
      trigger.click();
      flush();
      expect(shown()).toBe(true);
      trigger.click();
      flush();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(shown()).toBe(true); // still there for the exit animation
      await wait(200);
      flush();
      expect(shown()).toBe(false);
      trigger.click();
      flush();
      expect(shown()).toBe(true);
      trigger.click(); // close, and open again before the exit animation ends
      flush();
      trigger.click();
      flush();
      await wait(200);
      flush();
      expect(shown()).toBe(true);
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });
});
