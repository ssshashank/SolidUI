import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Button } from "../button";
import {
  BottomActionBar,
  BottomActionBarActions,
  BottomActionBarClose,
  BottomActionBarCount,
  BottomActionBarDivider,
} from "./index";

describe("<BottomActionBar />", () => {
  it("renders floating Portal action bar and dismisses on close button without Solid 2.0 diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [open, setOpen] = createSignal(true);
      const dispose = render(
        () => (
          <BottomActionBar open={open()} onDismiss={() => setOpen(false)}>
            <BottomActionBarCount count={2} label="selected" />
            <BottomActionBarDivider />
            <BottomActionBarActions>
              <Button variant="primary" size="sm">
                Restart
              </Button>
            </BottomActionBarActions>
            <BottomActionBarClose onClick={() => setOpen(false)} />
          </BottomActionBar>
        ),
        host
      );
      flush();

      const region = document.body.querySelector('[role="region"][aria-label="Action bar"]');
      expect(region).not.toBeNull();
      expect(region!.parentElement).toBe(document.body);
      expect(region!.textContent).toContain("2selected");

      const closeBtn = region!.querySelector('button[aria-label="Dismiss action bar"]') as HTMLButtonElement | null;
      expect(closeBtn).not.toBeNull();
      closeBtn!.click();
      flush();
      expect(open()).toBe(false);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
