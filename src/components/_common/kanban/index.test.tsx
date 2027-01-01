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
  it("its dropdown triggers are one button each (no button inside a button); a menu opens, and choosing closes it", async () => {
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
      expect(group.getAttribute("aria-expanded")).toBe("false"); // choosing closes the menu
      const streams = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === "All streams") as HTMLButtonElement;
      expect(streams.getAttribute("aria-haspopup")).toBe("menu");
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });

  it("a card dropped before the next frame does not leave the board stuck in dragging", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const moves: string[] = [];
    const dispose = render(() => <Kanban columns={columns} cards={[card("a", "todo", "Web"), card("b", "doing", "API")]} onCardMove={(id, to) => moves.push(id + ":" + to)} />, host);
    flush();
    const el = (id: string) => [...host.querySelectorAll<HTMLElement>("[draggable=true]")].find((c) => c.textContent!.includes("Card " + id))!;
    const fire = (on: Element, type: string) => {
      const e = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
      Object.defineProperty(e, "dataTransfer", { value: { setData() {}, getData: () => "a" } });
      on.dispatchEvent(e);
      flush();
    };
    for (const to of ["b", null]) {
      const target = to ? el(to) : [...host.querySelectorAll("div")].find((d) => d.className.includes("min-h-[340px]"))!;
      fire(el("a"), "dragstart");
      fire(target, "drop"); // no dragend: the card's element is gone
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      flush();
      expect(host.querySelectorAll("[draggable=true].pointer-events-none").length).toBe(0);
    }
    expect(moves).toEqual(["a:doing", "a:todo"]); // and back into the empty column
    dispose();
    host.remove();
  });
});
