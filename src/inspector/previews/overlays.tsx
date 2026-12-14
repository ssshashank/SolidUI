import { createSignal, For } from "solid-js";
import {
  BottomActionBar,
  BottomActionBarActions,
  BottomActionBarClose,
  BottomActionBarCount,
  BottomActionBarDivider,
} from "../../components/_common/bottomActionBar";
import { BottomSheet, DeleteConfirmBottomSheet } from "../../components/_common/bottomSheet";
import { Button } from "../../components/_common/button";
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
} from "../../components/_common/contextMenu";
import { Drawer, type DrawerSide, type DrawerSize } from "../../components/_common/drawer";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "../../components/_common/dropdown";
import { Modal } from "../../components/_common/modal";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../components/_common/popover";
import Tooltip from "../../components/_common/tooltip";
import { createClipboard } from "../../reactive/createClipboard";
import type { Placement } from "../../reactive/createFloatingPopper";
import { notifySooner } from "../sooner";

const TRIGGER_BTN_CLASS =
  "inline-flex items-center justify-center rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary transition-[transform,background-color,color,border-color] duration-[160ms] ease-[var(--ease-out)] hover:bg-bg-surface-3 active:scale-[0.97] cursor-pointer";

export function ModalPreview() {
  const [placement, setPlacement] = createSignal<"center" | "top">("center");

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setPlacement((p) => (p === "center" ? "top" : "center"))}
        >
          Placement: {placement()}
        </Button>

        <Modal.Root>
          <Modal.Trigger class={TRIGGER_BTN_CLASS}>
            Open Modal
          </Modal.Trigger>
          <Modal.Body
            placement={placement()}
            class="w-[380px] rounded-xl border border-border bg-bg-surface p-5 text-text-primary"
          >
            <Modal.Header class="mb-2">
              <Modal.Title class="text-base font-semibold text-text-primary">
                Deploy Configuration
              </Modal.Title>
              <Modal.Subtitle class="mt-1 text-xs text-text-secondary">
                Rendered in a Portal with backdrop blur and Escape support.
              </Modal.Subtitle>
            </Modal.Header>
            <Modal.Content class="my-3 rounded-md border border-border-subtle bg-bg-surface-2 p-3 text-xs text-text-secondary">
              Active placement mode: <span class="font-mono text-text-primary">{placement()}</span>
            </Modal.Content>
            <Modal.Footer class="flex justify-end gap-2">
              <Modal.Close class="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer">
                Cancel
              </Modal.Close>
              <Modal.Close
                class="inline-flex items-center justify-center rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white transition-[background-color] duration-[150ms] ease-[var(--ease-out)] hover:bg-primary-500 cursor-pointer"
                onClick={() => notifySooner(`Modal configuration applied (${placement()})`, "success", 2200)}
              >
                Apply
              </Modal.Close>
            </Modal.Footer>
          </Modal.Body>
        </Modal.Root>
      </div>
    </div>
  );
}

export function DropdownPreview() {
  const [lastAction, setLastAction] = createSignal("None");
  const { copy } = createClipboard(1500);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <Dropdown>
          <DropdownTrigger style="w-auto" class={TRIGGER_BTN_CLASS}>
            Container Actions ▾
          </DropdownTrigger>
          <DropdownContent class="min-w-[180px]">
            <DropdownItem
              onClick={() => {
                setLastAction("Inspect");
                notifySooner("Inspecting container details", "info", 2000);
              }}
            >
              Inspect
            </DropdownItem>
            <DropdownItem
              onClick={() => {
                setLastAction("Restart");
                notifySooner("Container restart queued", "success", 2200);
              }}
            >
              Restart
            </DropdownItem>
            <DropdownItem
              class="text-danger-subtle-text"
              onClick={() => {
                setLastAction("Remove");
                notifySooner("Container marked for removal", "warning", 2200);
              }}
            >
              Remove
            </DropdownItem>
          </DropdownContent>
        </Dropdown>

        <Dropdown>
          <DropdownTrigger style="w-auto" class={TRIGGER_BTN_CLASS}>
            Align End ▾
          </DropdownTrigger>
          <DropdownContent alignEnd class="min-w-[160px]">
            <DropdownItem
              onClick={() => {
                setLastAction("Copy ID");
                copy("ctr_9f4c8b1e23a0", undefined, "Copied container ID");
              }}
            >
              Copy ID
            </DropdownItem>
            <DropdownItem
              onClick={() => {
                setLastAction("Export JSON");
                notifySooner("Exported container spec as JSON", "info", 2000);
              }}
            >
              Export JSON
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>

      <p class="text-xs text-text-secondary">
        Last clicked action: <span class="font-mono text-text-primary">{lastAction()}</span>
      </p>
    </div>
  );
}

export function PopoverPreview() {
  const [placement, setPlacement] = createSignal<Placement>("bottom-start");
  const placements: Placement[] = ["bottom-start", "bottom-end", "top", "right"];

  return (
    <div class="flex flex-wrap items-center gap-2.5">
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          setPlacement((curr) => placements[(placements.indexOf(curr) + 1) % placements.length])
        }
      >
        Placement: {placement()}
      </Button>
      <Popover>
        <PopoverTrigger style="w-auto rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-surface-3">
          Open Popover
        </PopoverTrigger>
        <PopoverContent
          placement={placement()}
          style="w-64 rounded-lg border border-border-strong bg-bg-surface p-3.5 text-xs text-text-primary"
        >
          <p class="font-semibold text-text-primary">Environment Summary</p>
          <p class="mt-1 text-text-secondary">
            Rendered in a Portal via createFloatingPopper ({placement()}) and dismissed on Escape or outside click.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function TooltipPreview() {
  return (
    <div class="flex flex-wrap items-center gap-3 py-4">
      <Tooltip as="span" title="Top tooltip" placement="top">
        <Button variant="secondary" size="sm">
          Top
        </Button>
      </Tooltip>
      <Tooltip as="span" title="Right tooltip" placement="right">
        <Button variant="secondary" size="sm">
          Right
        </Button>
      </Tooltip>
      <Tooltip as="span" title="Bottom tooltip" placement="bottom">
        <Button variant="secondary" size="sm">
          Bottom
        </Button>
      </Tooltip>
      <Tooltip as="span" title="Left tooltip" placement="left">
        <Button variant="secondary" size="sm">
          Left
        </Button>
      </Tooltip>
    </div>
  );
}

export function SoonerPreview() {
  return (
    <div class="flex flex-col gap-3">
      <p class="text-xs text-text-secondary">
        Click any variant to portal a live toast to the bottom-right corner.
      </p>
      <div class="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => notifySooner("Default notification message", "default", 2500)}
        >
          Default
        </Button>
        <Button
          variant="success"
          size="sm"
          onClick={() => notifySooner("Container started cleanly", "success", 2500)}
        >
          Success
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => notifySooner("Connection timed out", "error", 2500)}
        >
          Error
        </Button>
        <Button
          variant="warning"
          size="sm"
          onClick={() => notifySooner("Memory usage above 85%", "warning", 2500)}
        >
          Warning
        </Button>
        <Button
          variant="info"
          size="sm"
          onClick={() => notifySooner("New image digest available", "info", 2500)}
        >
          Info
        </Button>
      </div>
    </div>
  );
}

const SAMPLE_WORKLOADS = ["api-gateway", "worker-queue", "redis-cache"] as const;

export function BottomActionBarPreview() {
  const [selected, setSelected] = createSignal<string[]>(["api-gateway", "worker-queue"]);
  const [floating, setFloating] = createSignal(false);

  const toggleItem = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-text-secondary">
          Select items below to show the contextual action bar.
        </span>
        <div class="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setFloating((v) => !v)}
          >
            Mode: {floating() ? "Floating Portal" : "Inline"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setSelected(
                selected().length === SAMPLE_WORKLOADS.length ? [] : [...SAMPLE_WORKLOADS]
              )
            }
          >
            {selected().length === SAMPLE_WORKLOADS.length ? "Clear" : "Select All"}
          </Button>
        </div>
      </div>

      <div class="space-y-1.5">
        <For each={SAMPLE_WORKLOADS}>
          {(item) => {
            const checked = () => selected().includes(item);
            return (
              <button
                type="button"
                onClick={() => toggleItem(item)}
                class={[
                  "flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors duration-[140ms] cursor-pointer",
                  checked()
                    ? "border-primary-subtle-border bg-primary-subtle-bg text-text-primary"
                    : "border-border bg-bg-surface-2/50 text-text-secondary hover:border-border-strong hover:text-text-primary",
                ]}
              >
                <span class="font-mono">{item}</span>
                <span
                  class={[
                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                    checked()
                      ? "bg-primary-600 text-white"
                      : "bg-bg-surface-3 text-text-tertiary",
                  ]}
                >
                  {checked() ? "Selected" : "Idle"}
                </span>
              </button>
            );
          }}
        </For>
      </div>

      <BottomActionBar
        open={selected().length > 0}
        floating={floating()}
        onDismiss={() => setSelected([])}
      >
        <BottomActionBarCount count={selected().length} label="selected" />
        <BottomActionBarDivider />
        <BottomActionBarActions>
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              notifySooner(`Restarting ${selected().length} workload(s)`, "success", 2200)
            }
          >
            Restart
          </Button>
          <Button
            variant="info"
            size="sm"
            onClick={() =>
              notifySooner(`Exported ${selected().length} manifest(s)`, "info", 2200)
            }
          >
            Export
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              notifySooner(`Removed ${selected().length} workload(s)`, "warning", 2200);
              setSelected([]);
            }}
          >
            Remove
          </Button>
        </BottomActionBarActions>
        <BottomActionBarClose onClick={() => setSelected([])} />
      </BottomActionBar>
    </div>
  );
}

export function BottomSheetPreview() {
  const [confirmOpen, setConfirmOpen] = createSignal(false);

  return (
    <div class="flex flex-wrap items-center gap-2.5">
      <BottomSheet.Root>
        <BottomSheet.Trigger class="inline-flex items-center justify-center rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer">
          Open Bottom Sheet
        </BottomSheet.Trigger>
        <BottomSheet.Body>
          <div class="flex flex-col gap-3">
            <div>
              <h3 class="text-sm font-semibold text-text-primary">Container Quick Actions</h3>
              <p class="mt-1 text-xs text-text-secondary">
                Portaled sheet anchored to the bottom edge with Escape and backdrop dismissal.
              </p>
            </div>
            <div class="flex flex-wrap justify-end gap-2 pt-2 border-t border-border-subtle">
              <BottomSheet.Close class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer">
                Cancel
              </BottomSheet.Close>
              <BottomSheet.Close
                class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                onClick={() => notifySooner("Bottom sheet action applied", "success", 2000)}
              >
                Confirm
              </BottomSheet.Close>
            </div>
          </div>
        </BottomSheet.Body>
      </BottomSheet.Root>

      <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
        Delete Confirm Sheet
      </Button>

      <DeleteConfirmBottomSheet
        open={confirmOpen()}
        onOpenChange={setConfirmOpen}
        title="Delete deployment?"
        body="This permanently removes the container snapshot and cannot be undone."
        confirmLabel="Delete Snapshot"
        onConfirm={() => {
          setConfirmOpen(false);
          notifySooner("Snapshot deleted", "warning", 2200);
        }}
      />
    </div>
  );
}

export function DrawerPreview() {
  const [side, setSide] = createSignal<DrawerSide>("right");
  const [size, setSize] = createSignal<DrawerSize>("md");

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs text-text-secondary">Side:</span>
        <For each={["left", "right", "top", "bottom"] as DrawerSide[]}>
          {(s) => (
            <Button
              variant={side() === s ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSide(s)}
            >
              {s}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs text-text-secondary">Size:</span>
        <For each={["sm", "md", "lg"] as DrawerSize[]}>
          {(sz) => (
            <Button
              variant={size() === sz ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSize(sz)}
            >
              {sz}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center gap-2 pt-1">
        <Drawer side={side()} size={size()}>
          <Drawer.Trigger class="inline-flex items-center justify-center rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer">
            Open {side()} Drawer
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Workspace Inspector</Drawer.Title>
              <Drawer.Description>
                Slide-over panel anchored to the {side()} edge ({size()} size) with micro-animations.
              </Drawer.Description>
            </Drawer.Header>
            <Drawer.Body>
              <div class="space-y-3 text-xs">
                <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3">
                  <p class="font-medium text-text-primary">Reactive Portal</p>
                  <p class="mt-1 text-text-secondary">
                    Locks body scroll, dismisses on Escape or backdrop click, and animates with --ease-drawer.
                  </p>
                </div>
                <div class="rounded-lg border border-border-subtle bg-bg-surface-2 p-3">
                  <p class="font-medium text-text-primary">Placement</p>
                  <p class="mt-1 text-text-secondary">
                    Supports left, right, top, and bottom edges with sm, md, lg, xl, and full sizes.
                  </p>
                </div>
              </div>
            </Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close class="rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer">
                Cancel
              </Drawer.Close>
              <Drawer.Close
                class="rounded-md border border-primary-700/40 bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-500 cursor-pointer"
                onClick={() => notifySooner(`Saved ${side()} drawer settings`, "success", 2000)}
              >
                Save Changes
              </Drawer.Close>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer>
      </div>
    </div>
  );
}

export function ContextMenuPreview() {
  const [showBookmarks, setShowBookmarks] = createSignal(true);
  const [showFullUrls, setShowFullUrls] = createSignal(false);
  const [person, setPerson] = createSignal("pedro");

  return (
    <div class="flex flex-col gap-3">
      <ContextMenu>
        <ContextMenuTrigger class="flex h-36 w-full items-center justify-center rounded-lg border border-dashed border-border-strong bg-bg-surface-2/60 text-xs text-text-secondary transition-colors hover:border-primary-500/60 hover:text-text-primary cursor-context-menu">
          Right click anywhere here (or long-press on touch)
        </ContextMenuTrigger>

        <ContextMenuContent class="w-60">
          <ContextMenuItem onSelect={() => notifySooner("Navigated Back", "info", 1800)}>
            <span>Back</span>
            <ContextMenuShortcut>⌘[</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem disabled>
            <span>Forward</span>
            <ContextMenuShortcut>⌘]</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => notifySooner("Page Reloaded", "info", 1800)}>
            <span>Reload</span>
            <ContextMenuShortcut>⌘R</ContextMenuShortcut>
          </ContextMenuItem>

          <ContextMenuSub>
            <ContextMenuSubTrigger>More Tools</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem onSelect={() => notifySooner("Saved Page As...", "success", 1800)}>
                <span>Save Page As…</span>
                <ContextMenuShortcut>⇧⌘S</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => notifySooner("Created Shortcut", "success", 1800)}>
                <span>Create Shortcut…</span>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onSelect={() => notifySooner("Opened Developer Tools", "info", 1800)}>
                <span>Developer Tools</span>
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>

          <ContextMenuSeparator />

          <ContextMenuCheckboxItem
            checked={showBookmarks()}
            onCheckedChange={setShowBookmarks}
          >
            Show Bookmarks
          </ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem
            checked={showFullUrls()}
            onCheckedChange={setShowFullUrls}
          >
            Show Full URLs
          </ContextMenuCheckboxItem>

          <ContextMenuSeparator />
          <ContextMenuLabel>People</ContextMenuLabel>
          <ContextMenuRadioGroup value={person()} onValueChange={setPerson}>
            <ContextMenuRadioItem value="pedro">Pedro Duarte</ContextMenuRadioItem>
            <ContextMenuRadioItem value="colm">Colm Tuite</ContextMenuRadioItem>
          </ContextMenuRadioGroup>

          <ContextMenuSeparator />
          <ContextMenuItem
            variant="destructive"
            onSelect={() => notifySooner("Deleted selection", "warning", 1800)}
          >
            <span>Delete</span>
            <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      <p class="text-xs text-text-secondary">
        Bookmarks: <span class="font-mono text-text-primary">{showBookmarks() ? "On" : "Off"}</span>
        {" · "}
        Full URLs: <span class="font-mono text-text-primary">{showFullUrls() ? "On" : "Off"}</span>
        {" · "}
        Person: <span class="font-mono text-text-primary">{person()}</span>
      </p>
    </div>
  );
}
