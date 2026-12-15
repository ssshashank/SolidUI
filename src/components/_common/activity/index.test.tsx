import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Activity, type ActivityItem } from "./index";

const ITEMS: ActivityItem[] = [
  {
    id: "1",
    type: "add",
    author: "John Traveller",
    timestamp: "2 min ago",
    description: "has commented on your video",
    unread: true,
  },
  {
    id: "2",
    type: "comment",
    author: "John Traveller",
    timestamp: "2 min ago",
    description: "has commented on your video",
    message: "Awesome video! A well-crafted UI truly enhances the overall user experience.",
    showActions: true,
    unread: true,
  },
  {
    id: "3",
    type: "file",
    author: "John Traveller",
    timestamp: "2 min ago",
    description: "Add File",
    file: { name: "File Name", size: "24MB" },
  },
];

describe("<Activity />", () => {
  it("renders entries, messages, actions, and file rows without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onReply = vi.fn();
      const onDismiss = vi.fn();
      const onFileMenu = vi.fn();

      const dispose = render(
        () => <Activity items={ITEMS} onReply={onReply} onDismiss={onDismiss} onFileMenu={onFileMenu} />,
        host
      );
      flush();

      expect(host.querySelectorAll('[role="feed"]').length).toBe(1);
      expect(host.textContent).toContain("Awesome video!");
      expect(host.textContent).toContain("File Name");
      expect(host.textContent).toContain("24MB");

      const replyBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Replay")
      ) as HTMLButtonElement;
      replyBtn.click();
      flush();
      expect(onReply).toHaveBeenCalledWith(ITEMS[1]);

      const dismissBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Dismiss")
      ) as HTMLButtonElement;
      dismissBtn.click();
      flush();
      expect(onDismiss).toHaveBeenCalledWith(ITEMS[1]);

      const fileMenuBtn = host.querySelector('button[aria-label="File actions"]') as HTMLButtonElement;
      fileMenuBtn.click();
      flush();
      expect(onFileMenu).toHaveBeenCalledWith(ITEMS[2]);

      dispose();
    });

    expectNoDiagnostics(artifact);
  });
});
