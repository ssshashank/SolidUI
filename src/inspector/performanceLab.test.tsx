import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { PerformanceLab } from "./PerformanceLab";
import { findSkillBySlug, getSkillCategoryBadgeClass } from "./skills";

describe("<PerformanceLab /> and solidui-performance skill", () => {
  it("registers solidui-performance skill and colored category badges", () => {
    const skill = findSkillBySlug("solidui-performance");
    expect(skill).toBeDefined();
    expect(skill?.category).toBe("Performance");
    expect(getSkillCategoryBadgeClass("Performance")).toContain("border-success-subtle-border");
    expect(getSkillCategoryBadgeClass("Motion")).toContain("border-warning-subtle-border");
  });

  it("renders Core Web Vitals and runs all component benchmarks without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(() => <PerformanceLab />, host);
    try {
      flush();

      expect(host.textContent).toContain("Content Painting & Component Speed Lab");
      expect(host.textContent).toContain("FCP");
      expect(host.textContent).toContain("LCP");
      expect(host.textContent).toContain("CLS");
      expect(host.textContent).toContain("INP");
      expect(host.textContent).toContain("TTFB");
      expect(host.textContent).toContain("VirtualizedTable (5,000 rows)");

      const benchBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Run Component Benchmarks")
      );
      expect(benchBtn).toBeTruthy();
      benchBtn!.click();
      flush();

      expect(host.textContent).not.toContain("Not run");
      expect(host.textContent).toContain("nodes");

      const diagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter((msg) => msg.includes("[STRICT_") || msg.includes("[REACTIVE_"));
      expect(diagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
