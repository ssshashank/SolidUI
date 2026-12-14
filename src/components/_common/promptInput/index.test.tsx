import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import {
  PromptInput,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  type PromptInputMessage,
  type PromptInputStatus,
} from "./index";

describe("<PromptInput />", () => {
  it("submits message text on Enter, ignores Shift+Enter, and handles streaming stop without Solid diagnostics", () => {
    const submitted: PromptInputMessage[] = [];
    const onStop = vi.fn();
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [status, setStatus] = createSignal<PromptInputStatus>("ready");

    const dispose = render(
      () => (
        <PromptInput onSubmit={(msg) => { submitted.push(msg); }}>
          <PromptInputHeader>Context: solidUI</PromptInputHeader>
          <PromptInputBody>
            <PromptInputAttachments />
            <PromptInputTextarea placeholder="Ask AI..." />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools>
              <PromptInputButton variant="outline">Web Search</PromptInputButton>
            </PromptInputTools>
            <PromptInputSubmit status={status()} onStop={onStop} />
          </PromptInputFooter>
        </PromptInput>
      ),
      host
    );

    try {
      flush();

      const textarea = host.querySelector("textarea") as HTMLTextAreaElement;
      expect(textarea).toBeTruthy();

      const submitBtn = host.querySelector('button[aria-label="Send prompt"]') as HTMLButtonElement;
      expect(submitBtn.disabled).toBe(true);

      textarea.value = "Explain Solid 2.0 effects";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      flush();

      expect(submitBtn.disabled).toBe(false);

      // Shift+Enter should NOT submit
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, bubbles: true }));
      expect(submitted).toHaveLength(0);

      // Plain Enter submits
      textarea.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      expect(submitted).toHaveLength(1);
      expect(submitted[0].text).toBe("Explain Solid 2.0 effects");
      expect(submitted[0].files).toEqual([]);

      // Switch to streaming and click stop
      setStatus("streaming");
      flush();

      const stopBtn = host.querySelector('button[aria-label="Stop generating"]') as HTMLButtonElement;
      expect(stopBtn).toBeTruthy();
      stopBtn.click();
      expect(onStop).toHaveBeenCalledTimes(1);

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
