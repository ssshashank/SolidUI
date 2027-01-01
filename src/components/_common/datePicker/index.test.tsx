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

  it("works with the keyboard alone, also over a month's end, and stays inside min and max", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const [day, setDay] = createSignal<Date | null>(new Date(2027, 0, 30));
      const dispose = render(() => <DatePicker label="Day" value={day()} onChange={setDay} minDate={new Date(2027, 0, 5)} maxDate={new Date(2027, 2, 20)} />, host);
      flush();
      const field = host.querySelector("button")!;
      const key = (k: string, more: KeyboardEventInit = {}) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...more }));
        flush();
      };
      const at = () => (document.activeElement as HTMLElement).dataset.at;
      expect(field.getAttribute("aria-label")).toContain("Day: ");
      field.focus();
      key("ArrowDown");
      expect(at()).toBe("2027-1-30"); // the chosen day has the focus
      expect(document.querySelectorAll("[role=gridcell][tabindex='0']").length).toBe(1);
      key("ArrowRight");
      key("ArrowRight");
      expect(at()).toBe("2027-2-1"); // over the end of the month
      key("ArrowUp");
      expect(at()).toBe("2027-1-25");
      key("PageDown", { shiftKey: true });
      expect(at()).toBe("2027-3-20"); // a year on is after max
      key("PageUp");
      key("PageUp");
      key("PageUp");
      expect(at()).toBe("2027-1-5"); // min
      key("End");
      expect(at()).toBe("2027-1-9");
      (document.activeElement as HTMLElement).click(); // Enter on a button
      flush();
      expect(day()?.getDate()).toBe(9);
      expect(document.querySelector("[role=dialog]")).toBeNull();
      expect(document.activeElement).toBe(field);
      field.click();
      flush();
      key("Escape");
      expect(document.querySelector("[role=dialog]")).toBeNull();
      expect(document.activeElement).toBe(field);
      key("Delete");
      expect(day()).toBeNull();
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });

  it("TimePicker works with the keyboard alone", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const dispose = render(() => <TimePicker label="Meeting" format="12h" defaultValue={{ hours: 9, minutes: 33 }} />, host);
    flush();
    const field = host.querySelector("button")!;
    const at = () => document.activeElement as HTMLElement;
    const key = (k: string, shiftKey = false) => {
      at().dispatchEvent(new KeyboardEvent("keydown", { key: k, shiftKey, bubbles: true, cancelable: true }));
      flush();
    };
    const enter = () => {
      at().click();
      flush();
    };
    field.focus();
    key("ArrowDown");
    await new Promise((r) => setTimeout(r, 0));
    flush();
    expect(at().textContent).toBe("09");
    key("ArrowDown");
    enter();
    expect(at().textContent).toBe("10");
    expect(field.textContent).toContain("10:33 AM");
    key("ArrowRight");
    expect(at().textContent).toBe("00"); // 33 is not in the list: its first one
    key("End");
    enter();
    key("ArrowRight");
    key("ArrowDown");
    enter();
    expect(field.textContent).toContain("10:55 PM");
    expect(field.getAttribute("aria-label")).toBe("Meeting: 10:55 PM");
    const done = [...document.querySelectorAll("button")].find((b) => b.textContent === "Done")!;
    done.focus();
    key("Tab");
    expect(at().textContent).toBe("10");
    key("Tab", true);
    expect(at()).toBe(done);
    key("Escape");
    expect(at()).toBe(field);
    expect(document.querySelector("[role=dialog]")).toBeNull();
    key("Delete");
    expect(field.textContent).toContain("Select time");
    dispose();
    host.remove();
  });

  it("months: the arrow keys go over the end of the year", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const [day, setDay] = createSignal<Date | null>(new Date(2026, 11, 1));
    const dispose = render(() => <DatePicker mode="month" value={day()} onChange={setDay} />, host);
    flush();
    host.querySelector("button")!.click();
    flush();
    expect((document.activeElement as HTMLElement).dataset.at).toBe("m11");
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect((document.activeElement as HTMLElement).dataset.at).toBe("m0");
    (document.activeElement as HTMLElement).click();
    flush();
    expect([day()?.getFullYear(), day()?.getMonth()]).toEqual([2027, 0]);
    dispose();
    host.remove();
  });
});
