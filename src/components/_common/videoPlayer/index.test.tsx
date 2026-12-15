import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { formatVideoTime, VideoPlayer } from "./index";

describe("<VideoPlayer />", () => {
  it("formats video durations correctly", () => {
    expect(formatVideoTime(0)).toBe("0:00");
    expect(formatVideoTime(75)).toBe("1:15");
    expect(formatVideoTime(3665)).toBe("1:01:05");
  });

  it("renders controls, mute toggle, and playback speed menu without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const dispose = render(
        () => (
          <VideoPlayer
            src="https://example.com/sample.mp4"
            title="Product Walkthrough"
          />
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("Product Walkthrough");
      expect(host.textContent).toContain("0:00 / 0:00");

      const muteBtn = host.querySelector('button[aria-label="Mute"]') as HTMLButtonElement;
      muteBtn.click();
      flush();
      expect(host.querySelector('button[aria-label="Unmute"]')).toBeTruthy();

      const speedBtn = host.querySelector('button[aria-label="Playback speed"]') as HTMLButtonElement;
      speedBtn.click();
      flush();

      const menu = host.querySelector('[role="menu"][aria-label="Playback speed options"]');
      expect(menu).toBeTruthy();
      const rate15 = Array.from(menu!.querySelectorAll('[role="menuitem"]')).find((b) =>
        b.textContent?.includes("1.5x")
      ) as HTMLButtonElement;
      rate15.click();
      flush();

      expect(speedBtn.textContent).toBe("1.5x");

      const miniBtn = host.querySelector('button[aria-label="Mini-player"]') as HTMLButtonElement;
      miniBtn.click();
      flush();
      expect(host.textContent).toContain("Playing in mini-player");
      expect(host.querySelector('button[aria-label="Exit mini-player"]')).toBeTruthy();

      const restoreBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Restore player")
      ) as HTMLButtonElement;
      restoreBtn.click();
      flush();
      expect(host.querySelector('button[aria-label="Mini-player"]')).toBeTruthy();

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
