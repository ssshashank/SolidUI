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
});
