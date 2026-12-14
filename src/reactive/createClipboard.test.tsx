import { afterEach, describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { createClipboard } from "./createClipboard";
import { clearSooner, soonerState } from "../components/_common/sooner/store";
import { CodeBlock } from "../inspector/CodeBlock";
import { AppSoonerHost } from "../inspector/sooner";

describe("copy Sooner notifications", () => {
  afterEach(() => {
    clearSooner();
    vi.restoreAllMocks();
  });

  it("shows a Sooner toast when createClipboard copies text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    const { copy, copied } = createClipboard(1500);
    const ok = await copy("npm run build");
    flush();

    expect(ok).toBe(true);
    expect(copied()).toBe(true);
    expect(writeText).toHaveBeenCalledWith("npm run build");
    expect(soonerState.sooner.length).toBe(1);
    expect(soonerState.sooner[0].variant).toBe("success");
    expect(soonerState.sooner[0].content).toBe('Copied "npm run build"');
  });

  it("shows a descriptive Sooner toast in the DOM when CodeBlock Copy is clicked", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    const host = document.createElement("div");
    document.body.appendChild(host);

    const dispose = render(
      () => (
        <>
          <CodeBlock title="Button — Code & Usage" language="tsx" code={`<Button>Hi</Button>`} />
          <AppSoonerHost />
        </>
      ),
      host
    );
    flush();

    const copyBtn = host.querySelector("button");
    expect(copyBtn).not.toBeNull();
    copyBtn!.click();
    await Promise.resolve();
    await Promise.resolve();
    flush();

    expect(soonerState.sooner.length).toBe(1);
    expect(soonerState.sooner[0].content).toBe("Copied Button — Code & Usage to clipboard");
    expect(document.body.textContent).toContain("Copied Button — Code & Usage to clipboard");

    dispose();
    host.remove();
  });
});
