import { createMemo, createSignal, For, Show } from "solid-js";
import { LucideIcon } from "../../components/_icons/lucide";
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
import { Input } from "../../components/_common/inputField";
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

const RECENT_ITEMS = [
  { id: "bmo", name: "Adventure Time BMO Nintendo Original", sales: "1,210 Sales", badgeBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400", short: "B" },
  { id: "norte", name: "NorteDesignGo", sales: "1,210 Sales", badgeBg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400", short: "N" },
  { id: "moon", name: "MoonSpirit", sales: "970 Sales", badgeBg: "bg-rose-500/15 text-rose-600 dark:text-rose-400", short: "C" },
  { id: "purple", name: "Purpleheartstore", sales: "235 Sales", badgeBg: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300", short: "P" },
];

const QUICK_ACTIONS = [
  { id: "analytics", label: "Product Analytics", icon: "TrendingUp" as const, shortcut: "R" },
  { id: "shop", label: "Shop Analyzer", icon: "Store" as const, shortcut: "Y" },
  { id: "keyword", label: "Keyword Research", icon: "ScanSearch" as const, shortcut: "F" },
];

export function ModalPreview() {
  const [placement, setPlacement] = createSignal<"top" | "center" | "bottom" | "top-right">("center");
  const [query, setQuery] = createSignal("");
  const [tags, setTags] = createSignal<string[]>(["Analytics", "Shop", "Watchlist"]);
  const [activeIndex, setActiveIndex] = createSignal(0);

  const filteredRecent = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return RECENT_ITEMS;
    return RECENT_ITEMS.filter((item) => item.name.toLowerCase().includes(q));
  });

  const filteredActions = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return QUICK_ACTIONS;
    return QUICK_ACTIONS.filter((item) => item.label.toLowerCase().includes(q));
  });

  const totalItems = createMemo(() => filteredRecent().length + filteredActions().length);

  return (
    <div class="relative flex min-h-[220px] w-full flex-col justify-between">
      {/* Top-right placement selector */}
      <div class="flex justify-end">
        <div class="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-surface-2 p-1">
          <For each={["top", "center", "bottom", "top-right"] as const}>
            {(pos) => (
              <button
                type="button"
                onClick={() => setPlacement(pos)}
                class={[
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  placement() === pos
                    ? "bg-text-primary text-bg-base shadow-xs"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                {pos}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* Centered Open Modal trigger */}
      <div class="flex flex-1 items-center justify-center py-6">
        <Modal.Root>
          <Modal.Trigger class={TRIGGER_BTN_CLASS}>
            Open Modal
          </Modal.Trigger>
          <Modal.Body
            placement={placement()}
            class="w-full max-w-md rounded-2xl border border-border bg-bg-surface p-0 text-text-primary shadow-2xl overflow-hidden"
            onKeyDown={(e: KeyboardEvent) => {
              const count = totalItems();
              if (count === 0) return;
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((i) => (i + 1) % count);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((i) => (i - 1 + count) % count);
              }
            }}
          >
            {/* 1. Header: Search Bar */}
            <Modal.Header class="flex items-center gap-2 border-b border-border-subtle px-3.5 py-2.5">
              <LucideIcon name="Search" size={15} class="text-text-tertiary shrink-0" />
              <Input.Root>
                <Input.Field
                  type="text"
                  value={query()}
                  onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => {
                    setQuery(e.currentTarget.value);
                    setActiveIndex(0);
                  }}
                  placeholder="Search..."
                  style={{ border: "none", outline: "none", "box-shadow": "none" }}
                  class="flex-1 border-0 bg-transparent px-0 py-0 text-sm focus:border-transparent focus:outline-none focus:ring-0"
                />
              </Input.Root>
            </Modal.Header>

            {/* 2. Body: Searching For, Recent, Quick Actions */}
            <Modal.Content class="max-h-[340px] overflow-y-auto px-3.5 py-2.5 space-y-3">
              {/* Searching For */}
              <div>
                <p class="mb-2 text-[11px] font-medium text-text-tertiary">Searching For</p>
                <div class="flex flex-wrap items-center gap-1.5">
                  <For each={tags()}>
                    {(tag) => (
                      <span class="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-primary">
                        <span>{tag}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${tag}`}
                          onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                          class="text-text-tertiary hover:text-text-primary cursor-pointer"
                        >
                          <LucideIcon name="X" size={11} />
                        </button>
                      </span>
                    )}
                  </For>
                  <button
                    type="button"
                    onClick={() => {
                      const next = "Trending";
                      if (!tags().includes(next)) {
                        setTags((prev) => [...prev, next]);
                      }
                    }}
                    class="inline-flex items-center gap-1 rounded-full border border-border bg-bg-base px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
                  >
                    <span>Add New</span>
                  </button>
                </div>
              </div>

              {/* Recent */}
              <Show when={filteredRecent().length > 0}>
                <div class="border-t border-border-subtle pt-3">
                  <p class="mb-2 text-[11px] font-medium text-text-tertiary">Recent</p>
                  <div class="space-y-1">
                    <For each={filteredRecent()}>
                      {(item, idx) => (
                        <Modal.Close
                          as="button"
                          onClick={() => notifySooner(`Opened ${item.name}`, "info", 1800)}
                          class={[
                            "w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors cursor-pointer",
                            activeIndex() === idx()
                              ? "bg-bg-surface-2"
                              : "hover:bg-bg-surface-2",
                          ]}
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <span
                              class={[
                                "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                                item.badgeBg,
                              ]}
                            >
                              {item.short}
                            </span>
                            <span class="truncate text-xs font-medium text-text-primary">
                              {item.name}
                            </span>
                          </div>
                          <div class="flex items-center gap-2 shrink-0">
                            <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 text-[11px] text-text-secondary tabular-nums">
                              {item.sales}
                            </span>
                            <LucideIcon name="EllipsisVertical" size={13} class="text-text-tertiary" />
                          </div>
                        </Modal.Close>
                      )}
                    </For>
                  </div>
                </div>
              </Show>

              {/* Quick Actions */}
              <Show when={filteredActions().length > 0}>
                <div class="border-t border-border-subtle pt-3">
                  <p class="mb-2 text-[11px] font-medium text-text-tertiary">Quick Actions</p>
                  <div class="space-y-1">
                    <For each={filteredActions()}>
                      {(action, idx) => {
                        const globalIdx = () => filteredRecent().length + idx();
                        return (
                          <Modal.Close
                            as="button"
                            onClick={() => notifySooner(`Running ${action.label}`, "success", 1800)}
                            class={[
                              "w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-left transition-colors cursor-pointer",
                              activeIndex() === globalIdx()
                                ? "bg-bg-surface-2"
                                : "hover:bg-bg-surface-2",
                            ]}
                          >
                            <div class="flex items-center gap-2.5 min-w-0">
                              <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-surface-2 text-text-secondary">
                                <LucideIcon name={action.icon} size={13} />
                              </span>
                              <span class="text-xs font-medium text-text-primary">
                                {action.label}
                              </span>
                            </div>
                            <div class="flex items-center gap-1 shrink-0">
                              <kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-bg-surface-2 px-1 font-sans text-[10px] text-text-secondary">
                                ⌘
                              </kbd>
                              <kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-bg-surface-2 px-1 font-sans text-[10px] text-text-secondary">
                                {action.shortcut}
                              </kbd>
                            </div>
                          </Modal.Close>
                        );
                      }}
                    </For>
                  </div>
                </div>
              </Show>
            </Modal.Content>

            {/* 3. Footer: Keyboard Hints */}
            <Modal.Footer class="flex flex-wrap items-center gap-3.5 border-t border-border-subtle bg-bg-base/60 px-3.5 py-2 text-[11px] text-text-tertiary">
              <span class="inline-flex items-center gap-1.5">
                <kbd class="inline-flex h-5 w-5 items-center justify-center rounded border border-border bg-bg-surface text-text-secondary">
                  <LucideIcon name="ArrowDown" size={11} />
                </kbd>
                <kbd class="inline-flex h-5 w-5 items-center justify-center rounded border border-border bg-bg-surface text-text-secondary">
                  <LucideIcon name="ArrowUp" size={11} />
                </kbd>
                <span>Move</span>
              </span>

              <span class="inline-flex items-center gap-1.5">
                <kbd class="inline-flex h-5 w-5 items-center justify-center rounded border border-border bg-bg-surface text-text-secondary">
                  <LucideIcon name="CornerDownLeft" size={11} />
                </kbd>
                <span>Select</span>
              </span>

              <Modal.Close as="button" class="inline-flex items-center gap-1.5 hover:text-text-primary cursor-pointer">
                <kbd class="inline-flex h-5 items-center justify-center rounded border border-border bg-bg-surface px-1.5 font-mono text-[10px] text-text-secondary">
                  ESC
                </kbd>
                <span>Quit</span>
              </Modal.Close>
            </Modal.Footer>
          </Modal.Body>
        </Modal.Root>
      </div>
    </div>
  );
}

export function DropdownPreview() {
  const [placement, setPlacement] = createSignal<Placement>("bottom-start");
  const [darkMode, setDarkMode] = createSignal(false);
  const [lastAction, setLastAction] = createSignal("None");

  return (
    <div class="relative flex min-h-[220px] w-full flex-col justify-between">
      {/* Top-right placement selector */}
      <div class="flex justify-end">
        <div class="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-surface-2 p-1">
          <For each={["bottom-start", "bottom-end", "top-start", "top-end"] as const}>
            {(pos) => (
              <button
                type="button"
                onClick={() => setPlacement(pos)}
                class={[
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  placement() === pos
                    ? "bg-text-primary text-bg-base shadow-xs"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                {pos}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* Centered Dropdown Trigger */}
      <div class="flex flex-1 items-center justify-center py-6">
        <Dropdown>
          <DropdownTrigger
            style="w-auto"
            class="inline-flex items-center gap-2 rounded-xl border border-border bg-bg-surface px-3 py-2 text-xs font-medium text-text-primary shadow-xs hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=64&h=64&fit=crop"
              alt="Wei Chan"
              class="h-6 w-6 rounded-full object-cover"
            />
            <span>Wei Chan</span>
            <LucideIcon name="ChevronDown" size={14} class="text-text-tertiary" />
          </DropdownTrigger>

          <DropdownContent
            placement={placement()}
            class="w-[272px] rounded-2xl border border-border bg-bg-surface p-2 text-text-primary shadow-xl"
          >
            {/* Profile Header */}
            <div class="flex items-start justify-between gap-2 px-2 py-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="relative shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop"
                    alt="Wei Chan"
                    class="h-9 w-9 rounded-full object-cover"
                  />
                  <span class="absolute -right-0.5 -top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-white ring-2 ring-bg-surface">
                    <LucideIcon name="BadgeCheck" size={10} />
                  </span>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1 truncate text-xs">
                    <span class="font-semibold text-text-primary">Wei Chan</span>
                    <span class="text-text-tertiary">@weichan</span>
                  </div>
                  <p class="truncate text-[11px] text-text-tertiary">wei@alignui.com</p>
                </div>
              </div>
              <span class="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                PRO
              </span>
            </div>

            {/* Dark Mode Row */}
            <div class="flex items-center justify-between gap-2 rounded-xl px-2 py-2 text-xs text-text-primary hover:bg-bg-surface-2 transition-colors">
              <div class="flex items-center gap-2.5">
                <LucideIcon name="Moon" size={14} class="text-text-tertiary" />
                <span class="font-medium">Dark Mode</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode() ? "true" : "false"}
                aria-label="Toggle dark mode"
                onClick={(e) => {
                  e.stopPropagation();
                  const next = !darkMode();
                  setDarkMode(next);
                  setLastAction(next ? "Dark Mode: On" : "Dark Mode: Off");
                }}
                class={[
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                  darkMode() ? "bg-text-primary" : "bg-bg-surface-3 border border-border",
                ]}
              >
                <span
                  class={[
                    "inline-block h-3.5 w-3.5 rounded-full bg-bg-base shadow-xs transition-transform",
                    darkMode() ? "translate-x-4.5" : "translate-x-0.5",
                  ]}
                />
              </button>
            </div>

            <div class="my-1.5 h-px bg-border-subtle" />

            {/* Menu Items */}
            <div class="space-y-0.5">
              <DropdownItem
                class="flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium"
                onClick={() => {
                  setLastAction("Activity");
                  notifySooner("Opening Activity feed", "info", 1800);
                }}
              >
                <LucideIcon name="Activity" size={14} class="text-text-tertiary" />
                <span>Activity</span>
              </DropdownItem>
              <DropdownItem
                class="flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium"
                onClick={() => {
                  setLastAction("Integrations");
                  notifySooner("Opening Integrations", "info", 1800);
                }}
              >
                <LucideIcon name="LayoutGrid" size={14} class="text-text-tertiary" />
                <span>Integrations</span>
              </DropdownItem>
              <DropdownItem
                class="flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium"
                onClick={() => {
                  setLastAction("Settings");
                  notifySooner("Opening Settings", "info", 1800);
                }}
              >
                <LucideIcon name="Settings" size={14} class="text-text-tertiary" />
                <span>Settings</span>
              </DropdownItem>
            </div>

            <div class="my-1.5 h-px bg-border-subtle" />

            {/* Account Actions */}
            <div class="space-y-0.5">
              <DropdownItem
                class="flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium"
                onClick={() => {
                  setLastAction("Add Account");
                  notifySooner("Opening Add Account flow", "info", 1800);
                }}
              >
                <LucideIcon name="Plus" size={14} class="text-text-tertiary" />
                <span>Add Account</span>
              </DropdownItem>
              <DropdownItem
                class="flex items-center gap-2.5 rounded-xl px-2 py-2 text-xs font-medium"
                onClick={() => {
                  setLastAction("Logout");
                  notifySooner("Signed out", "warning", 1800);
                }}
              >
                <LucideIcon name="LogOut" size={14} class="text-text-tertiary" />
                <span>Logout</span>
              </DropdownItem>
            </div>

            <div class="px-2 pt-2 pb-1 text-[11px] text-text-tertiary">
              v.1.5.69 · Terms &amp; Conditions
            </div>
          </DropdownContent>
        </Dropdown>
      </div>

      <p class="text-center text-xs text-text-secondary">
        Last clicked action: <span class="font-mono text-text-primary">{lastAction()}</span>
      </p>
    </div>
  );
}

const INITIAL_TEAMMATES = [
  {
    id: "arlo",
    name: "Arlo Finch",
    email: "arlofinch@company.com",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop",
    status: "Online",
    tone: "online" as const,
  },
  {
    id: "juniper",
    name: "Juniper Lane",
    email: "juniperlane@company.com",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop",
    status: "Away (2 mins)",
    tone: "away" as const,
  },
  {
    id: "rowan",
    name: "Rowan Sage",
    email: "rowansage@company.com",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=64&h=64&fit=crop",
    status: "Away (2 days)",
    tone: "away" as const,
  },
  {
    id: "finnian",
    name: "Finnian York",
    email: "finnianyork@company.com",
    avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=64&h=64&fit=crop",
    status: "Inactive (1 year)",
    tone: "inactive" as const,
  },
];

export function PopoverPreview() {
  const [open, setOpen] = createSignal(false);
  const [placement, setPlacement] = createSignal<Placement>("bottom-start");
  const [inviteChips, setInviteChips] = createSignal<string[]>(["Richard Winson"]);
  const [inviteQuery, setInviteQuery] = createSignal("Tedd");
  const [teammates, setTeammates] = createSignal(INITIAL_TEAMMATES);
  const { copy } = createClipboard(1500);

  const handleInvite = () => {
    const raw = inviteQuery().trim();
    const names = [...inviteChips(), ...(raw ? [raw] : [])];
    if (names.length === 0) return;

    const added = names.map((name, idx) => ({
      id: `inv-${Date.now()}-${idx}`,
      name,
      email: `${name.toLowerCase().replace(/\s+/g, "")}@company.com`,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=64&h=64&fit=crop",
      status: "Online",
      tone: "online" as const,
    }));

    setTeammates((prev) => [...added, ...prev]);
    setInviteChips([]);
    setInviteQuery("");
    notifySooner(`Invited ${names.join(", ")}`, "success", 2000);
  };

  return (
    <div class="relative flex min-h-[220px] w-full flex-col justify-between">
      {/* Top-right placement selector */}
      <div class="flex justify-end">
        <div class="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-surface-2 p-1">
          <For each={["bottom-start", "bottom-end", "top", "right"] as const}>
            {(pos) => (
              <button
                type="button"
                onClick={() => setPlacement(pos)}
                class={[
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  placement() === pos
                    ? "bg-text-primary text-bg-base shadow-xs"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                {pos}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* Centered Popover Trigger */}
      <div class="flex flex-1 items-center justify-center py-6">
        <Popover open={open()} onOpenChange={setOpen}>
          <PopoverTrigger style="w-auto rounded-xl border border-border bg-bg-surface px-3.5 py-2 text-xs font-medium text-text-primary shadow-xs hover:bg-bg-surface-2 transition-colors">
            Invite Teammates
          </PopoverTrigger>
          <PopoverContent
            placement={placement()}
            style="w-[390px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-bg-surface p-0 text-text-primary shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div class="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <h3 class="text-sm font-semibold text-text-primary">Invite Teammates</h3>
              <button
                type="button"
                aria-label="Close popover"
                onClick={() => setOpen(false)}
                class="inline-flex h-6 w-6 items-center justify-center rounded-lg text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
              >
                <LucideIcon name="X" size={14} />
              </button>
            </div>

            <div class="p-4 space-y-3.5">
              {/* Invite Input + Button */}
              <div class="flex items-center gap-2">
                <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-full border border-border bg-bg-base/70 px-2 py-1.5">
                  <For each={inviteChips()}>
                    {(chip) => (
                      <span class="inline-flex items-center gap-1.5 rounded-full bg-bg-surface-2 py-0.5 pl-1 pr-2 text-xs font-medium text-text-primary">
                        <img
                          src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=48&h=48&fit=crop"
                          alt={chip}
                          class="h-5 w-5 rounded-full object-cover"
                        />
                        <span class="truncate max-w-[110px]">{chip}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${chip}`}
                          onClick={() => setInviteChips((prev) => prev.filter((c) => c !== chip))}
                          class="text-text-tertiary hover:text-text-primary cursor-pointer"
                        >
                          <LucideIcon name="X" size={11} />
                        </button>
                      </span>
                    )}
                  </For>
                  <Input.Root>
                    <Input.Field
                      type="text"
                      value={inviteQuery()}
                      onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) =>
                        setInviteQuery(e.currentTarget.value)
                      }
                      placeholder="Add name..."
                      style={{ border: "none", outline: "none", "box-shadow": "none" }}
                      class="min-w-[70px] flex-1 border-0 bg-transparent px-1 py-0 text-xs focus:border-transparent focus:outline-none"
                    />
                  </Input.Root>
                </div>

                <button
                  type="button"
                  onClick={handleInvite}
                  class="shrink-0 rounded-full bg-text-primary px-4 py-2 text-xs font-medium text-bg-base hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Invite
                </button>
              </div>

              {/* Shareable Link Banner */}
              <div class="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-bg-surface-2 p-3">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-bg-surface text-text-secondary">
                    <LucideIcon name="Link" size={14} />
                    <span class="absolute right-0 top-0 h-2 w-2 rounded-full bg-red-500 ring-2 ring-bg-surface-2" />
                  </div>
                  <div class="min-w-0">
                    <p class="truncate text-xs font-semibold text-text-primary">
                      Shareable Link is now Live!
                    </p>
                    <p class="truncate text-[11px] text-text-tertiary">
                      Create and get shareable link for this file.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copy("https://solidui.dev/share/team-invite", undefined, "Shareable link copied")
                  }
                  class="shrink-0 rounded-full border border-border bg-bg-surface px-3 py-1.5 text-[11px] font-medium text-text-primary hover:bg-bg-surface-3 transition-colors cursor-pointer"
                >
                  Get Link
                </button>
              </div>

              {/* Teammates List */}
              <div class="space-y-2 pt-0.5">
                <For each={teammates()}>
                  {(member) => (
                    <div class="flex items-center justify-between gap-2.5">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          class="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                        <div class="min-w-0">
                          <p class="truncate text-xs font-medium text-text-primary">
                            {member.name}
                          </p>
                          <p class="truncate text-[11px] text-text-tertiary">
                            {member.email}
                          </p>
                        </div>
                      </div>

                      <div class="flex items-center gap-2 shrink-0">
                        <span
                          class={[
                            "inline-flex items-center gap-1 text-[11px] font-medium",
                            member.tone === "online"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : member.tone === "away"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-red-600 dark:text-red-400",
                          ]}
                        >
                          <Show when={member.tone === "inactive"}>
                            <LucideIcon name="CircleAlert" size={11} />
                          </Show>
                          <span>{member.status}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={`More options for ${member.name}`}
                          onClick={() => notifySooner(`Selected ${member.name}`, "info", 1500)}
                          class="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border-subtle text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
                        >
                          <LucideIcon name="EllipsisVertical" size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

export function TooltipPreview() {
  return (
    <div class="flex min-h-[160px] w-full flex-wrap items-center justify-center gap-3 py-6">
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
    <div class="flex min-h-[160px] w-full flex-col items-center justify-center gap-3 text-center">
      <p class="text-xs text-text-secondary">
        Click any variant to portal a live toast to the bottom-right corner.
      </p>
      <div class="flex flex-wrap justify-center gap-2">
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
    <div class="flex min-h-[160px] w-full flex-wrap items-center justify-center gap-2.5">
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
    <div class="relative flex min-h-[220px] w-full flex-col justify-between">
      {/* Top-right Side & Size controls */}
      <div class="flex flex-wrap items-center justify-end gap-2">
        <div class="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-surface-2 p-1">
          <For each={["left", "right", "top", "bottom"] as DrawerSide[]}>
            {(s) => (
              <button
                type="button"
                onClick={() => setSide(s)}
                class={[
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  side() === s
                    ? "bg-text-primary text-bg-base shadow-xs"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                {s}
              </button>
            )}
          </For>
        </div>

        <div class="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-surface-2 p-1">
          <For each={["sm", "md", "lg"] as DrawerSize[]}>
            {(sz) => (
              <button
                type="button"
                onClick={() => setSize(sz)}
                class={[
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  size() === sz
                    ? "bg-text-primary text-bg-base shadow-xs"
                    : "text-text-secondary hover:text-text-primary",
                ]}
              >
                {sz}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* Centered Drawer trigger */}
      <div class="flex flex-1 items-center justify-center py-6">
        <Drawer side={side()} size={size()}>
          <Drawer.Trigger class={TRIGGER_BTN_CLASS}>
            Open {side()} Drawer
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>Payment Link Details</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body class="space-y-5 text-xs">
              {/* Amount */}
              <div class="flex items-center gap-3">
                <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-500/12 text-sky-500">
                  <LucideIcon name="SendHorizontal" size={16} />
                </div>
                <div>
                  <p class="text-[11px] text-text-tertiary">Amount</p>
                  <p class="text-lg font-semibold tracking-tight text-text-primary">100 USD</p>
                </div>
              </div>

              {/* Copy Link + Visit Link */}
              <div class="flex items-center gap-2">
                <div class="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-border bg-bg-base/70 px-3 py-2">
                  <span class="truncate font-mono text-[11px] text-text-primary">
                    https://arto.plus/preview/KJ098efajdkf
                  </span>
                  <button
                    type="button"
                    onClick={() => notifySooner("Payment link copied", "success", 1800)}
                    class="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <span>Copy</span>
                    <LucideIcon name="Copy" size={11} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => notifySooner("Opening payment link...", "info", 1800)}
                  class="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <span>Visit Link</span>
                  <LucideIcon name="SquareArrowOutUpRight" size={11} />
                </button>
              </div>

              {/* Transactions */}
              <div class="border-t border-border-subtle pt-4">
                <p class="mb-3 text-xs font-semibold text-text-primary">
                  Payment Link Transactions
                </p>
                <div class="space-y-2.5 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="text-text-tertiary">Status</span>
                    <span class="rounded-md bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Paid
                    </span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-text-tertiary">Created on</span>
                    <span class="font-medium text-text-primary">Aug 28, 2023 2:40 PM</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-text-tertiary">Expires on</span>
                    <span class="font-medium text-text-primary">Sept 6, 2023 1:40 PM</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-text-tertiary">Reference</span>
                    <span class="font-mono font-medium text-text-primary">019283</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-text-tertiary">Notes</span>
                    <span class="font-medium text-text-primary">for pizza party tonight</span>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div class="border-t border-border-subtle pt-4">
                <p class="mb-3 text-xs font-semibold text-text-primary">Timeline</p>
                <div class="space-y-3 pl-1">
                  <div class="flex items-start gap-2.5">
                    <LucideIcon name="Check" size={13} class="mt-0.5 shrink-0 text-sky-500" />
                    <div>
                      <p class="font-medium text-text-secondary">Created Payment Link</p>
                      <p class="text-[11px] text-text-tertiary">Aug 28, 2023 2:40 PM</p>
                    </div>
                  </div>
                  <div class="flex items-start gap-2.5">
                    <LucideIcon name="Check" size={13} class="mt-0.5 shrink-0 text-sky-500" />
                    <div>
                      <p class="font-medium text-text-secondary">Awaiting Payment</p>
                      <p class="text-[11px] text-text-tertiary">
                        Waiting for the recipient to make the payment.
                      </p>
                    </div>
                  </div>
                  <div class="flex items-start gap-2.5">
                    <span class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-sky-500 ring-4 ring-sky-500/15" />
                    <div>
                      <p class="font-semibold text-text-primary">Payment Complete</p>
                      <p class="text-[11px] text-text-tertiary">
                        You have received a payment of <span class="font-medium text-text-primary">100 USD</span>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Drawer.Body>
            <Drawer.Footer class="flex items-center justify-end gap-3">
              <Drawer.Close class="text-xs font-medium text-text-secondary underline underline-offset-4 hover:text-text-primary cursor-pointer">
                Cancel Request
              </Drawer.Close>
              <Drawer.Close
                class="rounded-full bg-text-primary px-4 py-2 text-xs font-medium text-bg-base hover:opacity-90 cursor-pointer"
                onClick={() => notifySooner("Payment request sent again", "success", 2000)}
              >
                Request this again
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
