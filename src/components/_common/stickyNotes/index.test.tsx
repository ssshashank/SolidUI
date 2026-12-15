import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { StickyNotes, type StickyNoteItem } from "./index";

describe("<StickyNotes />", () => {
  it("opens composer on click, adds a pin, and reveals detail view on hover without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onAddNote = vi.fn();
      const initialNotes: StickyNoteItem[] = [
        {
          id: "n-1",
          x: 25,
          y: 40,
          title: "Header spacing",
          content: "Increase top padding by 8px.",
          author: "Shekhar",
          color: "amber",
        },
      ];

      const dispose = render(
        () => (
          <StickyNotes notes={initialNotes} onAddNote={onAddNote}>
            <div class="p-8">Sample UI Surface</div>
          </StickyNotes>
        ),
        host
      );
      flush();

      // Hover over existing pin to reveal detailed card
      const pin = host.querySelector('[data-sticky-pin]') as HTMLElement;
      expect(pin).toBeTruthy();
      pin.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
      flush();
      expect(host.textContent).toContain("Header spacing");
      expect(host.textContent).toContain("Increase top padding by 8px.");

      // Click surface to open composer
      const canvas = host.querySelector('[role="region"][aria-label="Sticky notes canvas"]') as HTMLElement;
      canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 120, clientY: 80 }));
      flush();

      const composer = host.querySelector("[data-sticky-composer]");
      expect(composer).toBeTruthy();

      const titleInput = composer!.querySelector("input") as HTMLInputElement;
      const textarea = composer!.querySelector("textarea") as HTMLTextAreaElement;
      titleInput.value = "Button contrast";
      titleInput.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.value = "Use primary-600 here.";
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      flush();

      const addBtn = Array.from(composer!.querySelectorAll("button")).find((b) =>
        b.textContent?.trim() === "Add"
      ) as HTMLButtonElement;
      addBtn.click();
      flush();

      expect(onAddNote).toHaveBeenCalledTimes(1);
      expect(onAddNote.mock.calls[0]?.[0]?.title).toBe("Button contrast");
      expect(onAddNote.mock.calls[0]?.[0]?.content).toBe("Use primary-600 here.");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
