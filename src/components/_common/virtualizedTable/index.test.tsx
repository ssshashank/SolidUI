import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { VirtualizedTable, type VirtualizedTableColumn } from "./index";

interface RowItem extends Record<string, unknown> {
  id: number;
  name: string;
  region: string;
  latency: number;
}

const ROWS: RowItem[] = Array.from({ length: 5000 }, (_, i) => ({
  id: i + 1,
  name: `service-${String(i + 1).padStart(4, "0")}`,
  region: i % 2 === 0 ? "us-east-1" : "eu-west-1",
  latency: (i * 7) % 120,
}));

const COLUMNS: VirtualizedTableColumn<RowItem>[] = [
  { key: "id", header: "#", width: "70px", sortable: true, cell: (r) => r.id },
  { key: "name", header: "Service", sortable: true, cell: (r) => r.name },
  { key: "region", header: "Region", cell: (r) => r.region },
  { key: "latency", header: "Latency", align: "right", sortable: true, cell: (r) => `${r.latency}ms` },
];

describe("<VirtualizedTable />", () => {
  it("renders only the visible window of 5,000 rows, updates on scroll, and filters without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(
      () => (
        <VirtualizedTable
          data={ROWS}
          columns={COLUMNS}
          rowHeight={40}
          height={320}
          overscan={3}
          searchable
          showStats
        />
      ),
      host
    );

    try {
      flush();

      const renderedRows = host.querySelectorAll("[data-row-index]");
      // 320 / 40 = 8 visible + overscan -> far fewer than 5,000
      expect(renderedRows.length).toBeGreaterThan(0);
      expect(renderedRows.length).toBeLessThan(30);
      expect(host.textContent).toContain("service-0001");

      // Scroll down to row ~100 (4000px)
      const viewport = host.querySelector('div[style*="height: 320px"]') as HTMLDivElement;
      viewport.scrollTop = 4000;
      viewport.dispatchEvent(new Event("scroll"));
      flush();

      expect(host.textContent).toContain("service-0101");
      expect(host.textContent).not.toContain("service-0001");

      // Filter rows
      const search = host.querySelector('input[type="search"]') as HTMLInputElement;
      search.value = "service-4999";
      search.dispatchEvent(new Event("input", { bubbles: true }));
      flush();

      expect(host.querySelectorAll("[data-row-index]").length).toBe(1);
      expect(host.textContent).toContain("service-4999");

      const solidDiagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter((msg) => msg.includes("[STRICT_") || msg.includes("[REACTIVE_") || msg.includes("[EFFECT_"));
      expect(solidDiagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
