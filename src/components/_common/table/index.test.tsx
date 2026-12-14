import { fireEvent, render } from "@solidjs/testing-library";
import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";

import { Table, TableBody, TableHeader, TablePagination } from "./index";
import { createTableStore } from "./store";

const SAMPLE_DATA = [
  { id: 1, name: "api-gateway", image: "nginx:alpine", status: "Running" },
  { id: 2, name: "auth-service", image: "node:22-slim", status: "Running" },
  { id: 3, name: "redis-cache", image: "redis:7-alpine", status: "Paused" },
  { id: 4, name: "worker-queue", image: "python:3.12", status: "Exited" },
  { id: 5, name: "metrics-agent", image: "prom/node", status: "Running" },
  { id: 6, name: "postgres-db", image: "postgres:16", status: "Running" },
];

const SAMPLE_COLUMNS = [
  { key: "name", label: "Name", isSortable: true },
  { key: "image", label: "Image", isSortable: true },
  { key: "status", label: "Status" },
];

describe("<Table />", () => {
  test("renders pagination inside tfoot spanning all columns with visible chevrons", () => {
    const table = createTableStore(SAMPLE_DATA, SAMPLE_COLUMNS);
    const { container, getByText } = render(() => (
      <Table table={table} isSelectable isPagination>
        <TableHeader />
        <TableBody />
        <TablePagination />
      </Table>
    ));

    const tfoot = container.querySelector("table > tfoot");
    expect(tfoot).not.toBeNull();

    const footerCell = tfoot?.querySelector("tr > td");
    expect(footerCell).not.toBeNull();
    expect(footerCell?.getAttribute("colspan")).toBe("4");

    // Ensure no direct div child inside <table>
    expect(container.querySelector("table > div")).toBeNull();

    expect(getByText("Page 1 of 2")).toBeInTheDocument();

    // Disabled previous button still renders an SVG stroke (not empty string)
    const buttons = tfoot?.querySelectorAll("button") ?? [];
    expect(buttons.length).toBe(4);
    expect(buttons[0]).toBeDisabled();
    expect(buttons[0].querySelector("svg")?.getAttribute("stroke")).toBe("currentColor");

    // Navigate to page 2
    fireEvent.click(buttons[3]);
    flush();
    expect(getByText("Page 2 of 2")).toBeInTheDocument();
    expect(getByText("postgres-db")).toBeInTheDocument();
    expect(buttons[3]).toBeDisabled();
    expect(buttons[3].querySelector("svg")?.getAttribute("stroke")).toBe("currentColor");
  });

  test("table pagination triggers no Solid 2.0 reactivity diagnostics", async () => {
    const { artifact } = await captureArtifact(
      () => {
        const table = createTableStore(SAMPLE_DATA, SAMPLE_COLUMNS);
        const { getByText } = render(() => (
          <Table table={table} isSelectable isPagination>
            <TableHeader />
            <TableBody />
            <TablePagination />
          </Table>
        ));

        fireEvent.click(getByText("2"));
        flush();
        expect(getByText("Page 2 of 2")).toBeInTheDocument();
      },
      { scenario: "table-pagination" }
    );

    expectNoDiagnostics(artifact);
  });
});
