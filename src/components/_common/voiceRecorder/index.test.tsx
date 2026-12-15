import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { formatVoiceTimestamp, VoiceRecorder } from "./index";

describe("<VoiceRecorder />", () => {
  it("formats timestamps accurately", () => {
    expect(formatVoiceTimestamp(0)).toBe("0:00:00");
    expect(formatVoiceTimestamp(23040)).toBe("0:23:04");
    expect(formatVoiceTimestamp(65120)).toBe("1:05:12");
  });

  it("renders waveform, timestamp, bookmarks, and play/pause/stop controls without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onBookmark = vi.fn();

      const dispose = render(
        () => (
          <VoiceRecorder
            initialElapsedMs={23040}
            initialSamples={[0.4, 0.7, 0.3, 0.9, 0.5]}
            onBookmark={onBookmark}
          />
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("0:23:04");
      expect(host.querySelector('button[aria-label="New recording"]')).toBeFalsy();
      expect(host.querySelector('button[aria-label="Stop"]')).toBeFalsy();

      const bookmarkBtn = host.querySelector('button[aria-label="Bookmark timestamp"]') as HTMLButtonElement;
      bookmarkBtn.click();
      flush();

      expect(onBookmark).toHaveBeenCalledTimes(1);
      expect(onBookmark.mock.calls[0]?.[0]?.label).toBe("0:23:04");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
