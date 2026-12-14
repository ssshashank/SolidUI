import { createMemo, createSignal, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { CodeBlock } from "../CodeBlock";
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
