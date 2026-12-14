import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { DatePicker, type DateRangeValue } from "./index";
import { formatTimeValue, TimePicker, type TimeValue } from "../timePicker";

describe("<DatePicker /> and <TimePicker />", () => {
  it("supports DatePicker single, range, and month modes without Solid 2.0 diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [mode, setMode] = createSignal<"single" | "range" | "month">("single");
      const [single, setSingle] = createSignal<Date | null>(new Date(2026, 11, 14));
      const [range, setRange] = createSignal<DateRangeValue>({ start: null, end: null });

      const dispose = render(
        () => (
          <div>
            <button type="button" data-testid="range-btn" onClick={() => setMode("range")}>
              Range
            </button>
            <button type="button" data-testid="month-btn" onClick={() => setMode("month")}>
              Month
            </button>
            <DatePicker
              inline
              mode={mode()}
              value={single()}
              onChange={setSingle}
              rangeValue={range()}
              onRangeChange={setRange}
            />
          </div>
        ),
        host
      );
      flush();

      const cells = Array.from(host.querySelectorAll('[role="gridcell"]')) as HTMLButtonElement[];
      const day20 = cells.find((c) => c.textContent?.trim() === "20");
      expect(day20).toBeDefined();
      day20!.click();
      flush();
      expect(single()?.getDate()).toBe(20);

      // Switch to range mode and select start & end
      (host.querySelector('[data-testid="range-btn"]') as HTMLButtonElement).click();
      flush();
      const rangeCells = Array.from(host.querySelectorAll('[role="gridcell"]')) as HTMLButtonElement[];
      rangeCells.find((c) => c.textContent?.trim() === "10")!.click();
      flush();
      rangeCells.find((c) => c.textContent?.trim() === "15")!.click();
      flush();
      expect(range().start?.getDate()).toBe(10);
      expect(range().end?.getDate()).toBe(15);

      // Switch to month mode and click Mar
      (host.querySelector('[data-testid="month-btn"]') as HTMLButtonElement).click();
      flush();
      const marBtn = Array.from(host.querySelectorAll("button")).find(
        (b) => b.textContent?.trim() === "Mar"
      );
      expect(marBtn).toBeDefined();
      marBtn!.click();
      flush();
      expect(single()?.getMonth()).toBe(2);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });

  it("supports TimePicker 12h/24h formats and stepper mode without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [time, setTime] = createSignal<TimeValue | null>({ hours: 14, minutes: 30, seconds: 0 });
      expect(formatTimeValue(time(), "12h", false)).toBe("02:30 PM");
      expect(formatTimeValue(time(), "24h", true)).toBe("14:30:00");

      const dispose = render(
        () => <TimePicker inline format="12h" variant="steppers" value={time()} onChange={setTime} />,
        host
      );
      flush();

      const incHour = host.querySelector('button[aria-label="Increment hour"]') as HTMLButtonElement;
      expect(incHour).not.toBeNull();
      incHour.click();
      flush();
      expect(time()?.hours).toBe(15);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
