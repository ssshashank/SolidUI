import { describe, expect, it, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "./index";

describe("<ContextMenu />", () => {
  it("opens on contextmenu, triggers items/checkbox/radio/submenu, closes on Escape, without Solid diagnostics", () => {
    const actions: string[] = [];
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [showBookmarks, setShowBookmarks] = createSignal(true);
    const [person, setPerson] = createSignal("pedro");

    const dispose = render(
      () => (
        <ContextMenu>
          <ContextMenuTrigger>Right click here</ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onSelect={() => actions.push("back")}>
              <span>Back</span>
              <ContextMenuShortcut>⌘[</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuCheckboxItem
              checked={showBookmarks()}
              onCheckedChange={setShowBookmarks}
            >
              Show Bookmarks
            </ContextMenuCheckboxItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger>More Tools</ContextMenuSubTrigger>
              <ContextMenuSubContent>
                <ContextMenuItem onSelect={() => actions.push("save")}>Save Page</ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
            <ContextMenuSeparator />
            <ContextMenuLabel>People</ContextMenuLabel>
            <ContextMenuRadioGroup value={person()} onValueChange={setPerson}>
              <ContextMenuRadioItem value="pedro">Pedro</ContextMenuRadioItem>
              <ContextMenuRadioItem value="colm">Colm</ContextMenuRadioItem>
            </ContextMenuRadioGroup>
          </ContextMenuContent>
        </ContextMenu>
      ),
      host
    );

    try {
      flush();

      const trigger = host.querySelector("div") as HTMLElement;
      trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 120, clientY: 140 }));
      flush();

      const menu = document.body.querySelector('[role="menu"]') as HTMLElement;
      expect(menu).toBeTruthy();
      expect(menu.getAttribute("data-state")).toBe("open");

      // Click checkbox item
      const checkboxItem = menu.querySelector('[role="menuitemcheckbox"]') as HTMLButtonElement;
      expect(checkboxItem.getAttribute("aria-checked")).toBe("true");
      checkboxItem.click();
      flush();
      expect(showBookmarks()).toBe(false);

      // Re-open and test radio item
      trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 120, clientY: 140 }));
      flush();
      const colmRadio = Array.from(menu.querySelectorAll('[role="menuitemradio"]')).find((el) =>
        el.textContent?.includes("Colm")
      ) as HTMLButtonElement;
      colmRadio.click();
      flush();
      expect(person()).toBe("colm");

      // Re-open and test submenu + Escape
      trigger.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: 120, clientY: 140 }));
      flush();
      const subTrigger = Array.from(menu.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("More Tools")
      ) as HTMLButtonElement;
      subTrigger.click();
      flush();
      const submenu = document.body.querySelector('[data-context-submenu="true"]') as HTMLElement;
      expect(submenu).toBeTruthy();

      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      flush();
      expect(menu.getAttribute("data-state")).toBe("closed");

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
