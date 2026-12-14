import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Avatar } from "../components/_common/avatar";
import { DeleteConfirmBottomSheet } from "../components/_common/bottomSheet";
import { Calendar } from "../components/_common/calendar";
import { Input } from "../components/_common/inputField";
import { Skeleton, TableSkeleton } from "../components/_common/skeleton";
import { createSyncSignal } from "../reactive/createSyncSignal";
import { createLocalId } from "../utils/createLocalId";
import { COMPONENT_CATALOG } from "./catalog";
import { PREVIEW_REGISTRY } from "./previews";

describe("inspector catalog and newly ported modules", () => {
  it("registers a live preview for every catalog entry", () => {
    for (const item of COMPONENT_CATALOG) {
      expect(PREVIEW_REGISTRY[item.slug], `Missing preview for ${item.slug}`).toBeDefined();
    }
  });

  it("supports createSyncSignal synchronous reads and unique createLocalId", () => {
    const [busy, setBusy] = createSyncSignal(false);
    expect(busy()).toBe(false);
    setBusy(true);
    expect(busy()).toBe(true);

    const a = createLocalId();
    const b = createLocalId();
    expect(a).not.toBe(b);
  });

  it("renders Avatar, Input, Skeleton, DeleteConfirmBottomSheet, and interactive Calendar without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const [selectedDate, setSelectedDate] = createSignal<Date | null>(null);
      const [sheetOpen, setSheetOpen] = createSignal(false);

      const dispose = render(
        () => (
          <div>
            <Avatar.Root>
              <Avatar.Container>
                <Avatar.Fallback text="Shekhar Sharma" />
                <Avatar.Badge />
              </Avatar.Container>
            </Avatar.Root>
            <Input.Root>
              <Input.Label for="test-email">Email</Input.Label>
              <Input.Field id="test-email" type="email" />
              <Input.Error>Invalid email</Input.Error>
            </Input.Root>
            <Skeleton.Root>
              <Skeleton.Text lines={2} width="1/2" />
            </Skeleton.Root>
            <TableSkeleton rows={2} columns={2} />
            <Calendar.Root value={selectedDate()} onChange={setSelectedDate}>
              <Calendar.Trigger />
              <Calendar.Body>
                <Calendar.Panel />
              </Calendar.Body>
            </Calendar.Root>
            <DeleteConfirmBottomSheet
              open={sheetOpen()}
              onOpenChange={setSheetOpen}
              title="Delete?"
              body="Confirm deletion."
              onConfirm={() => setSheetOpen(false)}
            />
          </div>
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("SS");
      expect(host.querySelector("[data-form-error]")?.textContent).toBe("Invalid email");

      // Open Calendar trigger and pick day 15
      const calTrigger = host.querySelector('[role="combobox"]') as HTMLButtonElement | null;
      expect(calTrigger).not.toBeNull();
      calTrigger!.click();
      flush();

      const gridCell = Array.from(document.body.querySelectorAll('[role="gridcell"]')).find(
        (el) => el.textContent?.trim() === "15"
      ) as HTMLButtonElement | undefined;
      expect(gridCell).toBeDefined();
      gridCell!.click();
      flush();
      expect(selectedDate()?.getDate()).toBe(15);

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
