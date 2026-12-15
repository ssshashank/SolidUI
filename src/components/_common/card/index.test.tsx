import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { EventCard } from "./index";

describe("<EventCard />", () => {
  it("renders event metadata, attendees, trend, and action buttons without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onEdit = vi.fn();
      const onCopyLink = vi.fn();
      const onPublish = vi.fn();

      const dispose = render(
        () => (
          <EventCard
            date="June 4"
            time="7:00 PM"
            title="Rave"
            location="Miami, FL"
            amount="$0.00"
            trendLabel="Today"
            trendValue="0.0%"
            trendDirection="flat"
            statusLabel="Draft"
            showPublish
            onEdit={onEdit}
            onCopyLink={onCopyLink}
            onPublish={onPublish}
          />
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("Rave");
      expect(host.textContent).toContain("Miami, FL");
      expect(host.textContent).toContain("Draft");
      expect(host.textContent).toContain("$0.00");

      const buttons = Array.from(host.querySelectorAll("button"));
      buttons.find((b) => b.textContent?.includes("Edit Event"))?.click();
      buttons.find((b) => b.textContent?.includes("Copy Link"))?.click();
      buttons.find((b) => b.textContent?.includes("Publish"))?.click();

      expect(onEdit).toHaveBeenCalledTimes(1);
      expect(onCopyLink).toHaveBeenCalledTimes(1);
      expect(onPublish).toHaveBeenCalledTimes(1);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
