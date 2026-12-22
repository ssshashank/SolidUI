import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Kanban, type KanbanCard, type KanbanColumn } from "./index";

const columns: KanbanColumn[] = [
  { id: "todo", title: "To do", color: "gray" },
  { id: "doing", title: "Doing", color: "blue" },
];
const card = (id: string, columnId: string, stream: string): KanbanCard => ({
  id, key: id.toUpperCase(), title: "Card " + id, columnId, stream, completedDays: 1, totalDays: 3, targetDate: "Dec 24",
  assignee: { name: "Asha", initials: "A" },
});

describe("<Kanban />", () => {
  it("its dropdown triggers are one button each (no button inside a button), and they still open their menus", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(() => <Kanban columns={columns} cards={[card("a", "todo", "Web"), card("b", "doing", "API")]} />, host);
      flush();
      expect(host.querySelector("button button")).toBeNull();
      const group = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim().startsWith("Group:")) as HTMLButtonElement;
      expect(group).toBeTruthy();
      expect(group.getAttribute("aria-haspopup")).toBe("menu");
      expect(group.dataset.variant).toBe("default"); // drawn as the small Button
      expect(group.getAttribute("aria-expanded")).toBe("false");
      group.click();
      flush();
      expect(group.getAttribute("aria-expanded")).toBe("true");
      const byStream = [...document.querySelectorAll("button, [role=menuitem]")].find((b) => b.textContent?.trim() === "Group by Stream") as HTMLElement;
      expect(byStream).toBeTruthy();
      byStream.click();
      flush();
      expect(group.textContent?.trim()).toBe("Group: Stream");
      const streams = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === "All streams") as HTMLButtonElement;
      expect(streams.getAttribute("aria-haspopup")).toBe("menu");
      dispose();
      host.remove();
    });
    // opening a menu: DropdownContent's own effects relay `mounted` (a known perf warning of the dropdown, not of the Kanban)
    expectNoDiagnostics(artifact, { allow: ["EFFECT_RELAY_TEAR"] });
  });
});
