import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { TextEditor, type TextEditorAttachment } from "./index";

describe("<TextEditor />", () => {
  it("renders toolbar, initial content, attachments, and bottom bar without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const attachments: TextEditorAttachment[] = [
        { id: "1", name: "preview-1.png", url: "https://example.com/1.png", status: "uploading" },
        { id: "2", name: "preview-2.png", url: "https://example.com/2.png", status: "done" },
      ];

      const dispose = render(
        () => (
          <TextEditor
            initialHtml='These are the files you asked for <span data-mention="oliviarox">@oliviarox</span> 😃'
            initialFormats={["bold"]}
            attachments={attachments}
          />
        ),
        host
      );
      flush();

      const boldBtn = host.querySelector('button[aria-label="Bold"]') as HTMLButtonElement;
      expect(boldBtn).toBeTruthy();
      expect(boldBtn.getAttribute("aria-pressed")).toBe("true");

      boldBtn.click();
      flush();
      expect(boldBtn.getAttribute("aria-pressed")).toBe("false");

      const textbox = host.querySelector('[role="textbox"]') as HTMLDivElement;
      expect(textbox.textContent).toContain("@oliviarox");

      expect(host.querySelector('[aria-label="Uploading"]')).toBeTruthy();
      expect(host.querySelector('[aria-label="Uploaded"]')).toBeTruthy();

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });

  it("handles emoji insertion, clear, and send callbacks", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const onSend = vi.fn();
    const onClear = vi.fn();

    const dispose = render(
      () => (
        <TextEditor
          initialHtml="Hello team"
          onSend={onSend}
          onClear={onClear}
        />
      ),
      host
    );
    flush();

    // Open emoji picker and insert an emoji
    const emojiTrigger = host.querySelector('button[aria-label="Insert emoji"]') as HTMLButtonElement;
    emojiTrigger.click();
    flush();

    const emojiMenu = host.querySelector('[role="menu"][aria-label="Emoji picker"]');
    expect(emojiMenu).toBeTruthy();
    const firstEmoji = emojiMenu?.querySelector("button") as HTMLButtonElement;
    firstEmoji.click();
    flush();

    // Send message
    const sendBtn = host.querySelector('button[aria-label="Send message"]') as HTMLButtonElement;
    sendBtn.click();
    flush();

    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend.mock.calls[0]?.[0]?.blockStyle).toBe("Body 1");
    expect(onSend.mock.calls[0]?.[0]?.text).toContain("Hello team");

    // Clear editor
    const clearBtn = host.querySelector('button[aria-label="Clear editor"]') as HTMLButtonElement;
    clearBtn.click();
    flush();

    expect(onClear).toHaveBeenCalledTimes(1);
    const textbox = host.querySelector('[role="textbox"]') as HTMLDivElement;
    expect(textbox.textContent).toBe("");

    dispose();
    host.remove();
  });

  it("opens mention suggestions on '@' and inserts a mention pill", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const dispose = render(() => <TextEditor />, host);
    flush();

    const textbox = host.querySelector('[role="textbox"]') as HTMLDivElement;
    textbox.dispatchEvent(new KeyboardEvent("keydown", { key: "@", bubbles: true }));
    flush();

    const listbox = host.querySelector('[role="listbox"][aria-label="Mention suggestions"]');
    expect(listbox).toBeTruthy();

    const option = listbox?.querySelector('[role="option"]') as HTMLButtonElement;
    option.click();
    flush();

    expect(textbox.querySelector('[data-mention="oliviarox"]')).toBeTruthy();

    dispose();
    host.remove();
  });

  it("closes emoji picker on outside pointerdown", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const dispose = render(() => <TextEditor />, host);
    flush();

    const emojiTrigger = host.querySelector('button[aria-label="Insert emoji"]') as HTMLButtonElement;
    emojiTrigger.click();
    flush();
    expect(host.querySelector('[role="menu"][aria-label="Emoji picker"]')).toBeTruthy();

    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    flush();
    expect(host.querySelector('[role="menu"][aria-label="Emoji picker"]')).toBeFalsy();

    dispose();
    host.remove();
  });
});
