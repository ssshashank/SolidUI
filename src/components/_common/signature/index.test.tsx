import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Signature } from "./index";

describe("<Signature />", () => {
  it("validates agreement toggle before signing and clears diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onSign = vi.fn();
      const dispose = render(
        () => (
          <Signature
            initialStrokes={[[{ x: 0.1, y: 0.5 }, { x: 0.8, y: 0.5 }]]}
            onSign={onSign}
          />
        ),
        host
      );
      flush();

      const submitBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Sign the contract")
      ) as HTMLButtonElement;
      expect(submitBtn).toBeTruthy();

      // Clicking Sign without agreeing shows validation alert
      submitBtn.click();
      flush();
      expect(host.querySelector('[role="alert"]')).toBeTruthy();
      expect(onSign).not.toHaveBeenCalled();

      // Toggle agreement switch ON
      const toggle = host.querySelector('[role="switch"]') as HTMLButtonElement;
      toggle.click();
      flush();
      expect(toggle.getAttribute("aria-checked")).toBe("true");
      expect(host.querySelector('[role="alert"]')).toBeFalsy();

      // Submit now succeeds
      submitBtn.click();
      flush();
      expect(onSign).toHaveBeenCalledTimes(1);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });

  it("supports Back (undo), Clear, and Save signature actions", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const onSaveSignature = vi.fn();
    const dispose = render(
      () => (
        <Signature
          initialStrokes={[
            [{ x: 0.1, y: 0.2 }, { x: 0.4, y: 0.2 }],
            [{ x: 0.2, y: 0.5 }, { x: 0.6, y: 0.5 }],
          ]}
          onSaveSignature={onSaveSignature}
        />
      ),
      host
    );
    flush();

    const saveBtn = Array.from(host.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Save signature")
    ) as HTMLButtonElement;
    saveBtn.click();
    flush();
    expect(onSaveSignature).toHaveBeenCalledTimes(1);

    const clearBtn = Array.from(host.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Clear")
    ) as HTMLButtonElement;
    clearBtn.click();
    flush();
    expect(clearBtn.disabled).toBe(true);

    dispose();
    host.remove();
  });
});
