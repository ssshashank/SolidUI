import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "./index";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const items = () => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];

describe("<Dropdown />", () => {
  it("aria-expanded reads true / false; choosing an item runs it, closes the menu and focuses the trigger; no diagnostics", async () => {
    const picked = vi.fn();
    const { artifact } = await captureArtifact(async () => {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const dispose = render(
        () => (
          <Dropdown>
            <DropdownTrigger>Actions</DropdownTrigger>
            <DropdownContent>
              <DropdownItem onClick={() => picked("edit")}>Edit</DropdownItem>
              <DropdownItem onClick={(e: MouseEvent) => (picked("keep"), e.preventDefault())}>Keep open</DropdownItem>
            </DropdownContent>
          </Dropdown>
        ),
        host
      );
      flush();
      const trigger = host.querySelector("button")!;
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      trigger.click();
      flush();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(items().map((i) => i.textContent)).toEqual(["Edit", "Keep open"]);
      expect(items().every((i) => !i.hasAttribute("aria-haspopup"))).toBe(true); // an item is not a submenu
      // preventDefault in onClick keeps the menu open
      items()[1].click();
      flush();
      expect(picked).toHaveBeenLastCalledWith("keep");
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      // an ordinary item closes it and gives focus back to the trigger
      items()[0].click();
      flush();
      expect(picked).toHaveBeenLastCalledWith("edit");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(trigger);
      await wait(200); // the exit animation, then the menu is unmounted
      flush();
      expect(items().length).toBe(0);
      // Enter on a focused item chooses it, like a click
      trigger.click();
      flush();
      items()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      flush();
      expect(picked).toHaveBeenCalledTimes(3);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      // reopening before the exit animation ends keeps the same menu mounted
      trigger.click();
      flush();
      expect(items().length).toBe(2);
      dispose();
      host.remove();
    });
    expectNoDiagnostics(artifact);
  });

  it("an item outside a Dropdown still renders and runs its onClick", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const onClick = vi.fn();
    const dispose = render(() => <DropdownItem onClick={onClick}>Alone</DropdownItem>, host);
    flush();
    (host.querySelector("[role=menuitem]") as HTMLElement).click();
    expect(onClick).toHaveBeenCalledTimes(1);
    dispose();
    host.remove();
  });
});
