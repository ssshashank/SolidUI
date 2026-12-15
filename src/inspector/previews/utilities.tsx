import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { CodeBlock } from "../CodeBlock";
import {
  A11yPreferences,
  LiveRegion,
  SkipLink,
  VisuallyHidden,
  type LiveRegionHandle,
} from "../../components/_common/a11y";
import { Button } from "../../components/_common/button";
import { motionPress } from "../../utils/motion";
import { BoxIcons } from "../../components/_icons/box";
import { ChevronDownIcon } from "../../components/_icons/chevronDown";
import { ChevronLeftIcon } from "../../components/_icons/chevronLeft";
import { ChevronRightIcon } from "../../components/_icons/chevronRight";
import { ChevronUpIcon } from "../../components/_icons/chevronUp";
import { ChevronsUpDownIcon } from "../../components/_icons/chevronsUpDown";
import { ContainerIcon } from "../../components/_icons/container";
import { CopyIcon } from "../../components/_icons/copy";
import { CPUIcons } from "../../components/_icons/cpu";
import { DiskIOIcons } from "../../components/_icons/diskIO";
import { EjectIcon } from "../../components/_icons/eject";
import { EmptyMascotIcon } from "../../components/_icons/emptyMascot";
import { ExportIcon } from "../../components/_icons/export";
import { EyeIcon } from "../../components/_icons/eye";
import { FileIcon } from "../../components/_icons/file";
import { FilesIcon } from "../../components/_icons/files";
import { FolderIcon } from "../../components/_icons/folder";
import { HomeIcon } from "../../components/_icons/home";
import { InfoIcons } from "../../components/_icons/info";
import { LayersIcon } from "../../components/_icons/layers";
import { LinkIcon } from "../../components/_icons/link";
import { LUCIDE_ICON_NAMES, LucideIcon } from "../../components/_icons/lucide";
import { MemoryIcons } from "../../components/_icons/memory";
import { NetworkIcons } from "../../components/_icons/network";
import { PencilIcon } from "../../components/_icons/pencil";
import { PlayIcon } from "../../components/_icons/play";
import { PlusIcon } from "../../components/_icons/plus";
import { PortsIcon } from "../../components/_icons/ports";
import { StopIcon } from "../../components/_icons/stop";
import { TagsIcon } from "../../components/_icons/tag";
import { TrashIcon } from "../../components/_icons/trash";
import { VolumeIcon } from "../../components/_icons/volume";
import { createBGColorGenerator } from "../../reactive/createBgColor";
import { createClipboard } from "../../reactive/createClipboard";
import createInitial from "../../reactive/createInitials";
import { createMediaQuery } from "../../reactive/createMediaQuery";
import { createOTPCountdown } from "../../reactive/createOTPCountdown";
import { createDebounced } from "../../reactive/createDebounced";
import { createIdle } from "../../reactive/createIdle";
import { createInView } from "../../reactive/createInView";
import { createKeyCombo } from "../../reactive/createKeyCombo";
import { createLocalStorage } from "../../reactive/createLocalStorage";
import { createSyncSignal } from "../../reactive/createSyncSignal";
import { useTheme } from "../../reactive/createTheme";
import { notifyThemeChange } from "../sooner";
import { Canvas } from "../../components/_common/canvas";
import { Draggable } from "../../components/_common/draggable";
import { DiffViewer, type DiffFile } from "../../components/_common/diffViewer";
import { JsonTreeRenderer } from "../../components/_common/jsonRenderer";
import { Kanban, type KanbanCard, type KanbanColumn } from "../../components/_common/kanban";
import { StickyNotes, type StickyNoteItem } from "../../components/_common/stickyNotes";
import { Highlighter } from "../../components/_common/highlighter";
import { notifySooner } from "../sooner";
import { _CN } from "../../utils/cn";
import { createLocalId } from "../../utils/createLocalId";
import { deriveFileMeta } from "../../utils/file";
import { isSidebarRouteActive } from "../../utils/route";

const ICON_ITEMS = [
  { name: "BoxIcons", file: "box", Render: BoxIcons },
  { name: "ChevronDownIcon", file: "chevronDown", Render: ChevronDownIcon },
  { name: "ChevronLeftIcon", file: "chevronLeft", Render: ChevronLeftIcon },
  { name: "ChevronRightIcon", file: "chevronRight", Render: ChevronRightIcon },
  { name: "ChevronUpIcon", file: "chevronUp", Render: ChevronUpIcon },
  { name: "ChevronsUpDownIcon", file: "chevronsUpDown", Render: ChevronsUpDownIcon },
  { name: "ContainerIcon", file: "container", Render: ContainerIcon },
  { name: "CopyIcon", file: "copy", Render: CopyIcon },
  { name: "CPUIcons", file: "cpu", Render: CPUIcons },
  { name: "DiskIOIcons", file: "diskIO", Render: DiskIOIcons },
  { name: "EjectIcon", file: "eject", Render: EjectIcon },
  { name: "EmptyMascotIcon", file: "emptyMascot", Render: EmptyMascotIcon },
  { name: "ExportIcon", file: "export", Render: ExportIcon },
  { name: "EyeIcon", file: "eye", Render: EyeIcon },
  { name: "FileIcon", file: "file", Render: FileIcon },
  { name: "FilesIcon", file: "files", Render: FilesIcon },
  { name: "FolderIcon", file: "folder", Render: FolderIcon },
  { name: "HomeIcon", file: "home", Render: HomeIcon },
  { name: "InfoIcons", file: "info", Render: InfoIcons },
  { name: "LayersIcon", file: "layers", Render: LayersIcon },
  { name: "LinkIcon", file: "link", Render: LinkIcon },
  { name: "MemoryIcons", file: "memory", Render: MemoryIcons },
  { name: "NetworkIcons", file: "network", Render: NetworkIcons },
  { name: "PencilIcon", file: "pencil", Render: PencilIcon },
  { name: "PlayIcon", file: "play", Render: PlayIcon },
  { name: "PlusIcon", file: "plus", Render: PlusIcon },
  { name: "PortsIcon", file: "ports", Render: PortsIcon },
  { name: "StopIcon", file: "stop", Render: StopIcon },
  { name: "TagsIcon", file: "tag", Render: TagsIcon },
  { name: "TrashIcon", file: "trash", Render: TrashIcon },
  { name: "VolumeIcon", file: "volume", Render: VolumeIcon },
];

export function IconsPreview() {
  const [size, setSize] = createSignal(20);
  const [tab, setTab] = createSignal<"lucide" | "custom">("lucide");
  const [query, setQuery] = createSignal("");
  const [limit, setLimit] = createSignal(60);
  const { copy, isCopied } = createClipboard(1500);

  const filteredLucide = createMemo(() => {
    const q = query().trim().toLowerCase();
    if (!q) return LUCIDE_ICON_NAMES;
    return LUCIDE_ICON_NAMES.filter((name) => name.toLowerCase().includes(q));
  });

  const visibleLucide = createMemo(() => filteredLucide().slice(0, limit()));

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab("lucide")}
            class={[
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              tab() === "lucide"
                ? "border-primary-600 bg-primary-600 text-white"
                : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
            ]}
          >
            Lucide ({LUCIDE_ICON_NAMES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("custom")}
            class={[
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              tab() === "custom"
                ? "border-primary-600 bg-primary-600 text-white"
                : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
            ]}
          >
            Custom ({ICON_ITEMS.length})
          </button>
        </div>

        <div class="flex items-center gap-2 text-xs text-text-secondary">
          <span>Size: {size()}px</span>
          <input
            type="range"
            min="14"
            max="32"
            value={size()}
            onInput={(e) => setSize(Number(e.currentTarget.value))}
            class="accent-primary-500"
          />
        </div>
      </div>

      <Show when={tab() === "lucide"}>
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <input
              type="search"
              value={query()}
              onInput={(e) => {
                setQuery(e.currentTarget.value);
                setLimit(60);
              }}
              placeholder={`Search ${LUCIDE_ICON_NAMES.length} Lucide icons (e.g. ArrowRight, Search, Sparkles)...`}
              class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-primary-500"
            />
          </div>

          <p class="text-[11px] text-text-tertiary">
            Showing {visibleLucide().length} of {filteredLucide().length} Lucide icons · Click any icon to copy JSX
          </p>

          <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
            <For each={visibleLucide()}>
              {(name) => {
                const getSnippet = () => `<LucideIcon name="${name}" size={${size()}} />`;
                return (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => {
                      const snippet = getSnippet();
                      copy(snippet, name, `Copied ${snippet}`);
                    }}
                    class={[
                      "flex flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center cursor-pointer transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)]",
                      isCopied(name)
                        ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                        : "border-border bg-bg-base text-text-secondary hover:border-border-strong hover:text-text-primary",
                    ]}
                  >
                    <LucideIcon name={name} size={size()} />
                    <span class="w-full truncate font-mono text-[10px]">
                      {isCopied(name) ? "Copied!" : name}
                    </span>
                  </button>
                );
              }}
            </For>
          </div>

          <Show when={visibleLucide().length < filteredLucide().length}>
            <button
              type="button"
              onClick={() => setLimit((n) => n + 60)}
              class="mx-auto rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong cursor-pointer"
            >
              Load 60 more ({filteredLucide().length - visibleLucide().length} remaining)
            </button>
          </Show>
        </div>
      </Show>

      <Show when={tab() === "custom"}>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <For each={ICON_ITEMS}>
            {(item) => {
              const importLine = `import { ${item.name} } from "../components/_icons/${item.file}";`;
              return (
                <button
                  type="button"
                  ref={motionPress()}
                  onClick={() => copy(importLine, item.name, `Copied ${item.name} import`)}
                  class={[
                    "flex flex-col items-center justify-center gap-2 rounded-lg border p-3 text-center cursor-pointer transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)]",
                    isCopied(item.name)
                      ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                      : "border-border bg-bg-base text-text-secondary hover:border-border-strong hover:text-text-primary",
                  ]}
                >
                  <item.Render size={size()} />
                  <span class="w-full truncate font-mono text-[10px]">
                    {isCopied(item.name) ? "Copied!" : item.name}
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </Show>
    </div>
  );
}

function HookCard(props: {
  title: string;
  subtitle: string;
  code: string;
  children: JSX.Element;
}) {
  const [tab, setTab] = createSignal<"preview" | "code">("preview");

  return (
    <div class="overflow-hidden rounded-xl border border-border bg-bg-base">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2/50 px-4 py-2.5">
        <div class="min-w-0">
          <h3 class="truncate font-mono text-xs font-semibold text-text-primary">
            {props.title}
          </h3>
          <p class="truncate text-[11px] text-text-tertiary">{props.subtitle}</p>
        </div>

        <div class="inline-flex rounded-md border border-border bg-bg-surface p-0.5 text-[11px]">
          <button
            type="button"
            ref={motionPress()}
            onClick={() => setTab("preview")}
            class={[
              "rounded px-2.5 py-0.5 font-medium transition-colors cursor-pointer",
              tab() === "preview"
                ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                : "text-text-secondary hover:text-text-primary",
            ]}
          >
            Preview
          </button>
          <button
            type="button"
            ref={motionPress()}
            onClick={() => setTab("code")}
            class={[
              "rounded px-2.5 py-0.5 font-medium transition-colors cursor-pointer",
              tab() === "code"
                ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                : "text-text-secondary hover:text-text-primary",
            ]}
          >
            Code
          </button>
        </div>
      </div>

      <Show
        when={tab() === "preview"}
        fallback={
          <div class="p-3">
            <CodeBlock title={props.title} language="tsx" showLineNumbers={false} code={props.code} />
          </div>
        }
      >
        <div class="p-4">{props.children}</div>
      </Show>
    </div>
  );
}

export function ReactivePreview() {
  const [name, setName] = createSignal("Solid UI");
  const [bg, text] = createBGColorGenerator(() => name());
  const initials = createInitial(() => name());
  const isDesktop = createMediaQuery("(min-width: 768px)");
  const { copy, copied } = createClipboard(1500);
  const { theme, toggleTheme } = useTheme();
  const [syncVal, setSyncVal] = createSyncSignal("idle");
  const debouncedName = createDebounced(() => name(), 350);
  const idle = createIdle(4000);
  const inViewState = createInView({ threshold: 0.2 });
  const storedNote = createLocalStorage("solidui-reactive-note", "Persisted note");
  const [shortcutHits, setShortcutHits] = createSignal(0);
  createKeyCombo("shift+/", () => setShortcutHits((n) => n + 1));
  const otp = createOTPCountdown({
    fetchStatus: async () => ({
      expiresInSeconds: 180,
      resendInSeconds: 45,
      validitySeconds: 300,
    }),
  });

  return (
    <div class="flex flex-col gap-4">
      <HookCard
        title="createBGColorGenerator & createInitial"
        subtitle="Deterministic hex color pair and initials derived from any name"
        code={`const [bg, text] = createBGColorGenerator(() => name());\nconst initials = createInitial(() => name());`}
      >
        <div class="space-y-2.5">
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              style={{ "background-color": bg(), color: text() }}
            >
              {initials() || "?"}
            </div>
            <input
              id="reactive-name"
              type="text"
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
              class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 text-sm text-text-primary outline-none focus:border-primary-500"
            />
          </div>
          <p class="font-mono text-[11px] text-text-tertiary">
            hex: {bg()} · text: {text()}
          </p>
        </div>
      </HookCard>

      <HookCard
        title="useTheme, createMediaQuery & createClipboard"
        subtitle="Theme switching, responsive breakpoint tracking, and copy feedback"
        code={`const { theme, toggleTheme } = useTheme();\nconst isDesktop = createMediaQuery("(min-width: 768px)");\nconst { copy, copied } = createClipboard(1500);`}
      >
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-text-secondary">
            useTheme(): <span class="font-mono text-text-primary">{theme()}</span> ·
            createMediaQuery: <span class="font-mono text-text-primary">{isDesktop() ? "true" : "false"}</span>
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              onClick={() => notifyThemeChange(toggleTheme())}
              class="rounded border border-border bg-bg-surface-2 px-2.5 py-1 text-text-primary hover:border-border-strong cursor-pointer"
            >
              Toggle Theme
            </button>
            <button
              type="button"
              onClick={() => copy(name())}
              class="rounded border border-border bg-bg-surface-2 px-2.5 py-1 text-text-primary hover:border-border-strong cursor-pointer"
            >
              {copied() ? "Copied!" : "Test createClipboard"}
            </button>
          </div>
        </div>
      </HookCard>

      <HookCard
        title="createOTPCountdown & createSyncSignal"
        subtitle="Expiry/resend countdown timer and synchronous-read signal"
        code={`const [syncVal, setSyncVal] = createSyncSignal("idle");\nconst otp = createOTPCountdown({ fetchStatus });`}
      >
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-text-secondary">
            OTP: <span class="font-mono text-text-primary">{otp.expiresInLabel()}</span> ·
            SyncSignal: <span class="font-mono text-text-primary">{syncVal()}</span>
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSyncVal((v) => (v === "idle" ? "busy" : "idle"))}
              class="rounded border border-border bg-bg-surface-2 px-2.5 py-1 text-text-primary hover:border-border-strong cursor-pointer"
            >
              Flip SyncSignal
            </button>
            <button
              type="button"
              onClick={() => void otp.refresh()}
              class="rounded border border-border bg-bg-surface-2 px-2.5 py-1 text-text-primary hover:border-border-strong cursor-pointer"
            >
              Reset OTP
            </button>
          </div>
        </div>
      </HookCard>

      <HookCard
        title="createDebounced"
        subtitle="Debounces any reactive accessor with automatic timer cleanup"
        code={`const debouncedName = createDebounced(() => name(), 350);`}
      >
        <p class="font-mono text-xs text-text-secondary">
          Live: <span class="text-text-primary">{name()}</span> · Debounced (350ms):{" "}
          <span class="text-primary-500">{debouncedName()}</span>
        </p>
      </HookCard>

      <HookCard
        title="createIdle"
        subtitle="Detects pointer, keyboard, scroll, and touch inactivity"
        code={`const idle = createIdle(4000);\n// idle.isIdle() -> boolean`}
      >
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="text-text-tertiary">Stop moving pointer for 4s to trigger idle state.</span>
          <span
            class={[
              "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium",
              idle.isIdle()
                ? "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text"
                : "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text",
            ]}
          >
            {idle.isIdle() ? "Idle" : "Active"}
          </span>
        </div>
      </HookCard>

      <HookCard
        title="createLocalStorage"
        subtitle="Hydration-safe persistent storage signal with cross-tab sync"
        code={`const note = createLocalStorage("solidui-reactive-note", "Persisted note");\nnote.setValue("Updated");`}
      >
        <div class="flex items-center gap-2">
          <input
            type="text"
            value={storedNote.value()}
            onInput={(e) => storedNote.setValue(e.currentTarget.value)}
            class="min-w-0 flex-1 rounded border border-border bg-bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-text-primary outline-none focus:border-primary-500"
          />
          <button
            type="button"
            onClick={() => storedNote.remove()}
            class="shrink-0 rounded border border-border bg-bg-surface-2 px-2.5 py-1.5 text-xs text-text-secondary hover:border-border-strong hover:text-text-primary cursor-pointer"
          >
            Reset
          </button>
        </div>
      </HookCard>

      <HookCard
        title="createInView & createKeyCombo"
        subtitle="IntersectionObserver visibility and modifier-aware keyboard shortcuts"
        code={`const { ref, inView } = createInView({ threshold: 0.2 });\ncreateKeyCombo("shift+/", () => setHits((n) => n + 1));`}
      >
        <div
          ref={inViewState.ref}
          class="flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span class="text-text-secondary">
            createInView: <span class="font-mono text-text-primary">{inViewState.inView() ? "visible" : "hidden"}</span>
          </span>
          <span class="text-text-secondary">
            createKeyCombo("shift+/"): <span class="font-mono text-primary-500">{shortcutHits()} hits</span>
          </span>
        </div>
      </HookCard>
    </div>
  );
}

export function UtilsPreview() {
  const [path, setPath] = createSignal("/containers/9f4c8b1e23a0");
  const [sampleId, setSampleId] = createSignal(createLocalId());
  const isActive = () => isSidebarRouteActive(path(), "/containers");
  const fileMeta = () => deriveFileMeta("https://cdn.example.com/assets/diagram.png");

  return (
    <div class="flex flex-col gap-4">
      <div class="rounded-lg border border-border bg-bg-base p-3.5 text-xs">
        <p class="mb-2 font-medium text-text-primary">isSidebarRouteActive(pathname, "/containers")</p>
        <input
          type="text"
          value={path()}
          onInput={(e) => setPath(e.currentTarget.value)}
          class="w-full rounded-md border border-border bg-bg-surface-2 px-3 py-1.5 font-mono text-xs text-text-primary outline-none"
        />
        <p class="mt-2 text-text-secondary">
          Result: <span class="font-mono text-text-primary">{isActive() ? "true" : "false"}</span>
        </p>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg-base p-3.5 text-xs">
        <div class="space-y-1">
          <p class="font-medium text-text-primary">createLocalId() &amp; deriveFileMeta()</p>
          <p class="font-mono text-text-secondary">
            id: {sampleId()} · {fileMeta().fileName} ({fileMeta().mimeType})
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSampleId(createLocalId())}
          class="rounded border border-border bg-bg-surface-2 px-2.5 py-1 text-text-primary hover:border-border-strong cursor-pointer"
        >
          New ID
        </button>
      </div>

      <div class="rounded-lg border border-border bg-bg-base p-3.5 text-xs">
        <p class="mb-2 font-medium text-text-primary">Theme Tokens &amp; _CN Merge</p>
        <div class="flex flex-wrap gap-2">
          <span class={_CN("rounded px-2.5 py-1 text-xs", "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border")}>
            primary-subtle
          </span>
          <span class={_CN("rounded px-2.5 py-1 text-xs", "bg-success-subtle-bg text-success-subtle-text border border-success-subtle-border")}>
            success-subtle
          </span>
          <span class={_CN("rounded px-2.5 py-1 text-xs", "bg-warning-subtle-bg text-warning-subtle-text border border-warning-subtle-border")}>
            warning-subtle
          </span>
          <span class={_CN("rounded px-2.5 py-1 text-xs", "bg-danger-subtle-bg text-danger-subtle-text border border-danger-subtle-border")}>
            danger-subtle
          </span>
        </div>
      </div>
    </div>
  );
}

export function CanvasPreview() {
  return <Canvas height={360} />;
}

export function JsonRendererPreview() {
  return (
    <JsonTreeRenderer
      tree={{
        type: "Card",
        props: { title: "JSON-Driven Card", subtitle: "Rendered from a declarative JSON tree." },
        children: [
          { type: "Progress", props: { label: "Rollout", value: 72, variant: "success" } },
          { type: "Button", props: { label: "Trigger Action", variant: "primary" } },
        ],
      }}
    />
  );
}

export function DraggablePreview() {
  const [pos, setPos] = createSignal({ x: 16, y: 16 });
  const [snapPos, setSnapPos] = createSignal({ x: 240, y: 24 });
  const [axisPos, setAxisPos] = createSignal({ x: 24, y: 172 });

  return (
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <span>
          Free Card: <strong class="font-mono text-text-primary">({pos().x}, {pos().y})</strong> · Snap 24px:{" "}
          <strong class="font-mono text-text-primary">({snapPos().x}, {snapPos().y})</strong>
        </span>
        <button
          type="button"
          onClick={() => {
            setPos({ x: 16, y: 16 });
            setSnapPos({ x: 240, y: 24 });
            setAxisPos({ x: 24, y: 172 });
          }}
          class="rounded-md border border-border bg-bg-surface px-2.5 py-1 text-[11px] font-medium text-text-primary hover:border-border-strong cursor-pointer"
        >
          Reset Positions
        </button>
      </div>

      <div
        style={{
          "background-image": "radial-gradient(circle, var(--color-border) 1px, transparent 1px)",
          "background-size": "24px 24px",
        }}
        class="relative h-64 w-full overflow-hidden rounded-xl border border-border bg-bg-base"
      >
        <Draggable bounds="parent" position={pos()} onDrag={setPos}>
          <div class="w-44 rounded-xl border border-border bg-bg-surface p-3 shadow-sm">
            <div class="text-xs font-semibold text-text-primary">Free 2D Draggable</div>
            <div class="mt-0.5 text-[11px] text-text-secondary">Bounded to parent container</div>
          </div>
        </Draggable>

        <Draggable
          bounds="parent"
          grid={24}
          handle="[data-drag-handle]"
          position={snapPos()}
          onDrag={setSnapPos}
        >
          <div class="w-48 rounded-xl border border-primary-subtle-border bg-bg-surface p-3 shadow-sm">
            <div
              data-drag-handle=""
              class="mb-1.5 flex cursor-grab items-center justify-between rounded bg-bg-surface-2 px-2 py-1 text-[10px] font-mono text-text-tertiary active:cursor-grabbing"
            >
              <span>:: DRAG HANDLE</span>
              <span>24px</span>
            </div>
            <div class="text-xs font-semibold text-text-primary">Grid-Snapped Card</div>
          </div>
        </Draggable>

        <Draggable bounds="parent" axis="x" position={axisPos()} onDrag={setAxisPos}>
          <div class="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            ↔ X-Axis Locked Pill
          </div>
        </Draggable>
      </div>
    </div>
  );
}

const KANBAN_DEMO_COLUMNS: KanbanColumn[] = [
  { id: "backlog", title: "Backlog", color: "#64748b" },
  { id: "up_next", title: "Up next", color: "#3b82f6", delta: "-1" },
  { id: "in_progress", title: "In progress", color: "#10b981", wipLimit: 4, delta: "+1" },
  { id: "in_review", title: "In review", color: "#8b5cf6" },
  { id: "done", title: "Done this week", color: "#16a34a", delta: "+7", doneMetricLabel: "this week" },
];

const KANBAN_DEMO_CARDS: KanbanCard[] = [
  {
    id: "k1",
    key: "PLT-230",
    title: "App Store review",
    columnId: "backlog",
    stream: "Release",
    completedDays: 0,
    totalDays: 3,
    targetDate: "3 Dec",
    assignee: { name: "Maya Chen", initials: "MC" },
    onPathToLaunch: true,
  },
  {
    id: "k2",
    key: "PLT-233",
    title: "Analytics events v3",
    columnId: "backlog",
    stream: "Backend",
    completedDays: 0,
    totalDays: 2,
    targetDate: "7 Dec",
    assignee: { name: "Alex Kim", initials: "AK" },
  },
  {
    id: "k3",
    key: "PLT-236",
    title: "Empty states for receipts",
    columnId: "backlog",
    stream: "iOS",
    completedDays: 0,
    totalDays: 1,
    targetDate: "8 Dec",
    assignee: { name: "Maya Chen", initials: "MC" },
  },
  {
    id: "k4",
    key: "PLT-239",
    title: "Push notification copy",
    columnId: "backlog",
    stream: "Release",
    completedDays: 0,
    totalDays: 2,
    targetDate: "9 Dec",
    assignee: { name: "Sam Patel", initials: "SP" },
  },
  {
    id: "k5",
    key: "PLT-224",
    title: "Regression pass",
    columnId: "up_next",
    stream: "QA",
    completedDays: 0,
    totalDays: 3,
    targetDate: "30 Nov",
    assignee: { name: "Maya Chen", initials: "MC" },
    onPathToLaunch: true,
  },
  {
    id: "k6",
    key: "PLT-229",
    title: "Release notes and What's New",
    columnId: "up_next",
    stream: "Release",
    completedDays: 0,
    totalDays: 1,
    targetDate: "9 Dec",
    assignee: { name: "Sam Patel", initials: "SP" },
  },
  {
    id: "k7",
    key: "PLT-231",
    title: "App Store screenshots",
    columnId: "up_next",
    stream: "Release",
    completedDays: 0,
    totalDays: 2,
    targetDate: "8 Dec",
    assignee: { name: "Alex Kim", initials: "AK" },
  },
  {
    id: "k8",
    key: "PLT-221",
    title: "Payment sheet QA",
    columnId: "in_progress",
    stream: "QA",
    completedDays: 0,
    totalDays: 4,
    targetDate: "30 Nov",
    assignee: { name: "Maya Chen", initials: "MC" },
    onPathToLaunch: true,
  },
  {
    id: "k9",
    key: "PLT-212",
    title: "iOS checkout",
    columnId: "in_progress",
    stream: "iOS",
    completedDays: 9,
    totalDays: 6,
    targetDate: "3 Dec",
    assignee: { name: "Maya Chen", initials: "MC" },
    prNumber: "412",
    onPathToLaunch: true,
  },
  {
    id: "k10",
    key: "PLT-214",
    title: "Android checkout",
    columnId: "in_progress",
    stream: "Android",
    completedDays: 6,
    totalDays: 6,
    targetDate: "20 Nov",
    assignee: { name: "Alex Kim", initials: "AK" },
    prNumber: "410",
  },
  {
    id: "k11",
    key: "PLT-218",
    title: "Biometric lock prompt",
    columnId: "in_progress",
    stream: "iOS",
    completedDays: 2,
    totalDays: 3,
    targetDate: "2 Dec",
    assignee: { name: "Sam Patel", initials: "SP" },
    blocked: true,
  },
  {
    id: "k12",
    key: "PLT-219",
    title: "Webhook retry queue",
    columnId: "in_progress",
    stream: "Backend",
    completedDays: 1,
    totalDays: 2,
    targetDate: "4 Dec",
    assignee: { name: "Alex Kim", initials: "AK" },
  },
  {
    id: "k13",
    key: "PLT-205",
    title: "Dark mode tokens",
    columnId: "in_review",
    stream: "iOS",
    completedDays: 2,
    totalDays: 2,
    targetDate: "23 Nov",
    assignee: { name: "Maya Chen", initials: "MC" },
    prNumber: "401",
  },
  {
    id: "k14",
    key: "PLT-208",
    title: "Payments API v2",
    columnId: "in_review",
    stream: "Backend",
    completedDays: 4,
    totalDays: 5,
    targetDate: "20 Nov",
    assignee: { name: "Alex Kim", initials: "AK" },
    onPathToLaunch: true,
  },
  {
    id: "k15",
    key: "PLT-210",
    title: "Haptics on successful payment",
    columnId: "in_review",
    stream: "iOS",
    completedDays: 1,
    totalDays: 1,
    targetDate: "23 Nov",
    assignee: { name: "Maya Chen", initials: "MC" },
    prNumber: "404",
  },
  {
    id: "k16",
    key: "PLT-188",
    title: "Apple Pay entitlement",
    columnId: "done",
    stream: "iOS",
    completedDays: 1,
    totalDays: 1,
    targetDate: "done",
    assignee: { name: "Maya Chen", initials: "MC" },
  },
  {
    id: "k17",
    key: "PLT-176",
    title: "Checkout designs signed off",
    columnId: "done",
    stream: "iOS",
    completedDays: 3,
    totalDays: 3,
    targetDate: "done",
    assignee: { name: "Sam Patel", initials: "SP" },
  },
  {
    id: "k18",
    key: "PLT-191",
    title: "Card scanner",
    columnId: "done",
    stream: "Android",
    completedDays: 2,
    totalDays: 2,
    targetDate: "done",
    assignee: { name: "Alex Kim", initials: "AK" },
  },
];

export function KanbanPreview() {
  return (
    <Kanban
      columns={KANBAN_DEMO_COLUMNS}
      cards={KANBAN_DEMO_CARDS}
      shipDateLabel="Thu 3 Dec"
      initialVisiblePerColumn={3}
    />
  );
}

const DIFF_DEMO_FILES: DiffFile[] = [
  {
    id: "f1",
    path: "src/reactive/restoreOnClient.ts",
    status: "added",
    additions: 6,
    deletions: 2,
    hunks: [
      {
        header: "@@ -1,8 +1,12 @@",
        lines: [
          { type: "context", oldLine: 1, newLine: 1, content: 'import { isHydrating, onSettled } from "solid-js";' },
          { type: "context", oldLine: 2, newLine: 2, content: 'import { isServer } from "@solidjs/web";' },
          { type: "del", oldLine: 4, content: "export function restoreOnClient(fn: () => void) {" },
          { type: "del", oldLine: 5, content: "  if (!isServer) fn();" },
          { type: "add", newLine: 4, content: "export function restoreOnClient(restore: () => unknown): void {" },
          { type: "add", newLine: 5, content: "  const hydrating = !isServer && isHydrating();" },
          { type: "add", newLine: 6, content: "  if (!isServer && !hydrating) void restore();" },
          { type: "add", newLine: 7, content: "  onSettled(() => { if (hydrating) void restore(); });" },
          { type: "context", oldLine: 6, newLine: 8, content: "}" },
        ],
      },
    ],
  },
  {
    id: "f2",
    path: "src/components/_common/button/index.tsx",
    status: "modified",
    additions: 3,
    deletions: 1,
    hunks: [
      {
        header: "@@ -42,6 +42,8 @@",
        lines: [
          { type: "context", oldLine: 42, newLine: 42, content: 'const SIZE_MAP = {' },
          { type: "del", oldLine: 43, content: '  sm: "px-2.5 py-1 text-xs",' },
          { type: "add", newLine: 43, content: '  sm: "px-2.5 py-1 text-xs leading-tight",' },
          { type: "add", newLine: 44, content: '  xs: "px-2 py-0.5 text-[11px]",' },
          { type: "context", oldLine: 44, newLine: 45, content: "};" },
        ],
      },
    ],
  },
  {
    id: "f3",
    path: "bun.lock",
    status: "modified",
    additions: 48,
    deletions: 19,
    isLargeOrGenerated: true,
    hunks: [
      {
        header: "@@ -120,4 +120,6 @@",
        lines: [
          { type: "context", oldLine: 120, newLine: 120, content: '    "solid-js": "2.0.0",' },
          { type: "add", newLine: 121, content: '    "prismjs": "1.29.0",' },
        ],
      },
    ],
  },
];

export function DiffViewerPreview() {
  return (
    <DiffViewer
      title="Review Changes"
      baseRef="main"
      headRef="feat/solid-2-hydration"
      files={DIFF_DEMO_FILES}
    />
  );
}

export function A11yPreview() {
  const [live, setLive] = createSignal<LiveRegionHandle>();
  const [lastAnnouncement, setLastAnnouncement] = createSignal("");

  return (
    <div class="relative space-y-4">
      <SkipLink target="a11y-preview-main" class="!absolute" />
      <LiveRegion ref={setLive} />

      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            const msg = "Changes saved";
            setLastAnnouncement(msg);
            live()?.announce(msg);
          }}
        >
          Save
          <VisuallyHidden> (announces to screen readers on save)</VisuallyHidden>
        </Button>
        <Show when={lastAnnouncement()}>
          <span class="text-xs text-text-secondary">
            Last live-region announcement: <strong class="text-text-primary">{lastAnnouncement()}</strong>
          </span>
        </Show>
      </div>

      <A11yPreferences />

      <p id="a11y-preview-main" class="text-xs text-text-tertiary">
        Tab to this preview, then press Tab again — the Skip Link appears first, pointing at this paragraph.
      </p>
    </div>
  );
}

const INITIAL_STICKY_NOTES: StickyNoteItem[] = [
  {
    id: "sn-1",
    x: 24,
    y: 34,
    title: "Conversion KPI",
    content: "Let's highlight the +14.2% MoM growth badge in emerald.",
    author: "Olivia",
    createdAt: "2m ago",
    color: "amber",
  },
  {
    id: "sn-2",
    x: 74,
    y: 62,
    title: "CTA Contrast",
    content: "Button contrast looks great — ready for production.",
    author: "Shekhar",
    createdAt: "Just now",
    color: "sky",
  },
];

export function StickyNotesPreview() {
  const [notes, setNotes] = createSignal<StickyNoteItem[]>(INITIAL_STICKY_NOTES);

  return (
    <StickyNotes notes={notes()} onChange={setNotes} defaultAuthor="You">
      <div class="p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-xs font-medium text-text-tertiary">Q4 Launch Overview</p>
            <h3 class="text-lg font-semibold text-text-primary">Revenue &amp; Signups</h3>
          </div>
          <span class="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            +14.2% MoM
          </span>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5">
            <p class="text-[11px] text-text-tertiary">Monthly Revenue</p>
            <p class="mt-1 text-lg font-semibold text-text-primary">$48,920</p>
          </div>
          <div class="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5">
            <p class="text-[11px] text-text-tertiary">Active Users</p>
            <p class="mt-1 text-lg font-semibold text-text-primary">12,480</p>
          </div>
          <div class="rounded-xl border border-border-subtle bg-bg-base/70 p-3.5">
            <p class="text-[11px] text-text-tertiary">Conversion</p>
            <p class="mt-1 text-lg font-semibold text-text-primary">4.8%</p>
          </div>
        </div>
      </div>
    </StickyNotes>
  );
}

export function HighlighterPreview() {
  return (
    <div class="w-full py-2">
      <Highlighter
        alwaysShowToolbar
        initialHtml='Kree8 is led by a <mark style="background-color:rgba(59,130,246,0.18);color:#2563eb;border-radius:4px;padding:1px 4px">passionate team Satya,</mark> a brand strategist and creative mind, and Jay, a talented designer and developer. Together, we built Kree8 to deliver innovative design solutions tailored to each client&#39;s unique needs. Our vision is to help brands unlock their full potential through strategic, impactful, and visually stunning designs, while fostering long-lasting relationships built on trust and creativity.'
        onAskAi={(selected) =>
          notifySooner(
            selected ? `Ask AI about: "${selected}"` : "Ask AI ready — select text to rewrite or summarize",
            "info",
            2200
          )
        }
      />
    </div>
  );
}
