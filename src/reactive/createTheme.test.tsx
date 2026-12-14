import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import App from "../App";
import { useTheme } from "./createTheme";

describe("useTheme", () => {
  it("toggles between dark and light mode and updates documentElement", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    let api!: ReturnType<typeof useTheme>;
    const dispose = render(() => {
      api = useTheme();
      return <button onClick={api.toggleTheme}>{api.theme()}</button>;
    }, host);

    flush();
    const initial = api.theme();
    expect(document.documentElement.getAttribute("data-theme")).toBe(initial);

    host.querySelector("button")?.click();
    flush();

    const toggled = initial === "dark" ? "light" : "dark";
    expect(api.theme()).toBe(toggled);
    expect(document.documentElement.getAttribute("data-theme")).toBe(toggled);
    expect(document.documentElement.classList.contains(toggled)).toBe(true);
    expect(window.localStorage.getItem("solidui-theme")).toBe(toggled);

    dispose();
    host.remove();
  });

  it("switches theme presets and updates data-preset and localStorage", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    let api!: ReturnType<typeof useTheme>;
    const dispose = render(() => {
      api = useTheme();
      return <button onClick={() => api.setPreset("slate")}>{api.preset()}</button>;
    }, host);

    flush();
    host.querySelector("button")?.click();
    flush();

    expect(api.preset()).toBe("slate");
    expect(document.documentElement.getAttribute("data-preset")).toBe("slate");
    expect(window.localStorage.getItem("solidui-theme-preset")).toBe("slate");

    dispose();
    host.remove();
  });

  it("toggles theme and palette preset from App header without Solid diagnostics", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => <App />, host);
    flush();

    const modeBtn = host.querySelector('button[aria-label*="mode"]') as HTMLButtonElement | null;
    expect(modeBtn).not.toBeNull();

    const before = document.documentElement.getAttribute("data-theme");
    modeBtn!.click();
    flush();
    const after = document.documentElement.getAttribute("data-theme");
    expect(after).not.toBe(before);

    const pickerTrigger = host.querySelector('button[aria-label="Choose color theme"]') as HTMLButtonElement | null;
    expect(pickerTrigger).not.toBeNull();
    pickerTrigger!.click();
    flush();

    const sageBtn = document.body.querySelector('button[aria-label="Sage theme"]') as HTMLButtonElement | null;
    expect(sageBtn).not.toBeNull();
    sageBtn!.click();
    flush();
    expect(document.documentElement.getAttribute("data-preset")).toBe("sage");

    expect(warnSpy.mock.calls).toEqual([]);
    expect(errSpy.mock.calls).toEqual([]);

    warnSpy.mockRestore();
    errSpy.mockRestore();
    dispose();
    host.remove();
  });
});
