import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { BottomSheet } from "../components/_common/bottomSheet";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger, useDropdown } from "../components/_common/dropdown";
import { Drawer } from "../components/_common/drawer";
import { Modal } from "../components/_common/modal";
import { own, str, rows, type Ctx } from "./components-shared";

/** One menu row of a Dropdown: choosing it reports the id and closes the menu (it needs the Dropdown's own context). */
function DropdownRow(props: { item: Record<string, any>; c: Ctx }) {
  const dd = useDropdown();
  return (
    <DropdownItem
      aria-disabled={props.item.disabled === true ? "true" : undefined}
      onClick={() => {
        if (props.item.disabled === true) return;
        props.c.emit("select", { id: str(props.item.id) });
        dd.close();
      }}>
      {str(props.item.label)}
    </DropdownItem>
  );
}

/** The components that open over the page. */
export const OVERLAYS: Record<string, (c: Ctx) => JSX.Element> = {
  // The component renders only while open; Escape and backdrop dismissal call onOpenChange(false), which AGUI reports as 'close'.
  Modal: (c) => {
    const { value: open, send } = own(c, "open");
    return (
    <Modal.Root open={open() === true} onOpenChange={(v) => !v && send("close", {}, false)}>
      <Modal.Body placement={c.p("placement") ?? "center"} class="w-full max-w-md rounded-2xl border border-border bg-bg-surface p-4">
        <Show when={c.p("title")}>
          <h3 class="mb-3 text-sm font-semibold text-text-primary">{str(c.p("title"))}</h3>
        </Show>
        <div class="space-y-3">{c.children}</div>
      </Modal.Body>
    </Modal.Root>
    );
  },
  // Compound: the panel is Drawer + Content + Header + Title + Body; closing it (button, Escape, backdrop) fires "close"
  Drawer: (c) => {
    const { value: open, send } = own(c, "open");
    return (
    <Drawer open={open() === true} side={c.p("side") ?? "right"} size={c.p("size") ?? "md"} onOpenChange={(v) => !v && send("close", {}, false)}>
      <Drawer.Content side={c.p("side") ?? "right"} size={c.p("size") ?? "md"}>
        <Show when={c.p("title")}>
          <Drawer.Header>
            <Drawer.Title>{str(c.p("title"))}</Drawer.Title>
          </Drawer.Header>
        </Show>
        <Drawer.Body>{c.children}</Drawer.Body>
      </Drawer.Content>
    </Drawer>
    );
  },
  Dropdown: (c) => (
    <Dropdown>
      <DropdownTrigger>{str(c.p("label"))}</DropdownTrigger>
      <DropdownContent>
        <For each={rows(c.p("items"))}>{(it) => <DropdownRow item={it} c={c} />}</For>
      </DropdownContent>
    </Dropdown>
  ),
  BottomSheet: (c) => {
    const { value: open, send } = own(c, "open");
    return (
    <BottomSheet.Root open={open() === true} onOpenChange={(v: boolean) => !v && send("close", {}, false)}>
      <BottomSheet.Body>
        <Show when={c.p("title")}>
          <h2 class="mb-3 text-base font-semibold text-text-primary">{str(c.p("title"))}</h2>
        </Show>
        {c.children}
      </BottomSheet.Body>
    </BottomSheet.Root>
    );
  },
};
