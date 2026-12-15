import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { OTPInput } from "./index";

describe("<OTPInput />", () => {
  it("handles digit input, validation on incomplete submit, and onComplete/onVerify without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onComplete = vi.fn();
      const onVerify = vi.fn();

      const dispose = render(
        () => (
          <OTPInput
            initialValue="123"
            onComplete={onComplete}
            onVerify={onVerify}
          />
        ),
        host
      );
      flush();

      const inputs = Array.from(host.querySelectorAll("input")) as HTMLInputElement[];
      expect(inputs).toHaveLength(6);
      expect(inputs[0].value).toBe("1");
      expect(inputs[2].value).toBe("3");
      expect(inputs[3].value).toBe("");

      // Clicking Verify before completion shows alert
      const verifyBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Verify Account")
      ) as HTMLButtonElement;
      verifyBtn.click();
      flush();
      expect(host.querySelector('[role="alert"]')).toBeTruthy();
      expect(onVerify).not.toHaveBeenCalled();

      // Fill remaining 3 digits
      for (const [idx, val] of [
        [3, "4"],
        [4, "5"],
        [5, "6"],
      ] as const) {
        inputs[idx].value = val;
        inputs[idx].dispatchEvent(new Event("input", { bubbles: true }));
      }
      flush();

      expect(onComplete).toHaveBeenCalledWith("123456");

      verifyBtn.click();
      flush();
      expect(onVerify).toHaveBeenCalledWith("123456");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
