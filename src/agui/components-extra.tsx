import { own } from "./components-shared";
import { For, Show, createEffect, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { InlineCitation, InlineCitationCard, InlineCitationCardBody, InlineCitationCardTrigger, InlineCitationSource, InlineCitationText } from "../components/_common/inlineCitation";
import { Pills, PillsLabel } from "../components/_common/pills";
import { BottomNavbar } from "../components/_common/bottomNavbar";
import { Carousel } from "../components/_common/carousel";
import Tooltip from "../components/_common/tooltip";
import { SidebarActionButton, SidebarListItem, SidebarPanelHeader } from "../components/_common/sidebarPanel";
import { EmptyMascotIcon } from "../components/_icons/emptyMascot";
import { BoxIcons } from "../components/_icons/box";
import { HomeIcon } from "../components/_icons/home";
import { LayersIcon } from "../components/_icons/layers";
import { FolderIcon } from "../components/_icons/folder";
import { FileIcon } from "../components/_icons/file";
import { NetworkIcons } from "../components/_icons/network";
import { CPUIcons } from "../components/_icons/cpu";
import { MemoryIcons } from "../components/_icons/memory";
import { TagsIcon } from "../components/_icons/tag";
import { LinkIcon } from "../components/_icons/link";
import { EyeIcon } from "../components/_icons/eye";
import { InfoIcons } from "../components/_icons/info";
import { PlusIcon } from "../components/_icons/plus";
import { PlayIcon } from "../components/_icons/play";
import { PencilIcon } from "../components/_icons/pencil";
import { TrashIcon } from "../components/_icons/trash";
import { StopIcon } from "../components/_icons/stop";
import { ContainerIcon } from "../components/_icons/container";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../components/_common/resizable";
import { DiffViewer } from "../components/_common/diffViewer";
import { Kanban, type KanbanCard } from "../components/_common/kanban";
import { Canvas } from "../components/_common/canvas";
import { Highlighter } from "../components/_common/highlighter";
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, PromptInputTools } from "../components/_common/promptInput";
import { createSooner, type SoonerPosition } from "../components/_common/sooner";
import { HorizontalSlider } from "../components/_common/horizontalSlider";
import { FileUpload } from "../components/_common/uploadMedia";
import { VirtualizedTable } from "../components/_common/virtualizedTable";
import { safePicture } from "./addresses";
import type { Ctx } from "./components";
import { parseUnifiedDiff } from "./diff";

/**
 * Components whose manifest entry is one thing but whose library is several parts, so a mapping table row cannot describe them.
 * components.tsx spreads these into HAND_WRITTEN.
 */
const str = (v: unknown) => (v == null ? "" : String(v));
const https = (h: unknown) => (typeof h === "string" && /^https:\/\//.test(h) ? h : undefined);

const rows = (v: unknown): Record<string, any>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const opt = (v: unknown) => (v == null ? undefined : str(v));
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
const PALETTE = ["#3b82f6", "#f59e0b", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4"];

/** The icons a document can name (it cannot give an icon element). Same drawings the solidUI Sidebar uses. */
export const ICONS: Record<string, (p: { size?: number }) => JSX.Element> = {
  home: HomeIcon, box: BoxIcons, container: ContainerIcon, layers: LayersIcon, folder: FolderIcon, file: FileIcon, network: NetworkIcons,
  cpu: CPUIcons, memory: MemoryIcons, tag: TagsIcon, link: LinkIcon, eye: EyeIcon, info: InfoIcons, plus: PlusIcon, play: PlayIcon,
  pencil: PencilIcon, trash: TrashIcon, stop: StopIcon,
};
const icon = (name: unknown, size: number, fallback = "box") => {
  const I = ICONS[str(name)] ?? ICONS[fallback];
  return <I size={size} />;
};

export const EXTRA: Record<string, (c: Ctx) => JSX.Element> = {
  // The solidUI Sidebar's look (icon rail, then a panel) without its router: the rail items come from a list, the panel is the children.
  Sidebar: (c) => {
    const items = () => rows(c.p("items"));
    const { value: active, send } = own(c, "active");
    const h = () => Math.min(Math.max(num(c.p("height"), 360), 160), 1200);
    return (
      <aside class="agui-wide flex w-full flex-row overflow-hidden rounded-lg border border-border bg-bg-surface" style={{ height: `${h()}px` }}>
        <div class="flex w-[60px] shrink-0 flex-col justify-start border-r border-border-subtle py-1">
          <Show when={str(c.p("brand"))}>
            <header class="mb-4 mt-1 flex items-center justify-center">
              <div class="flex size-10 items-center justify-center rounded bg-primary-600 text-lg font-extrabold text-white">{str(c.p("brand")).slice(0, 2)}</div>
            </header>
          </Show>
          <ul class="flex flex-col items-center gap-1">
            <For each={items()}>
              {(item) => (
                <Tooltip
                  onClick={() => send("select", { id: str(item.id) }, str(item.id))}
                  title={str(item.label)}
                  placement="right"
                  as="li"
                  class={[
                    "flex h-11 w-11 cursor-pointer items-center justify-center rounded transition-all",
                    str(item.id) === str(active())
                      ? "bg-primary-subtle-bg text-primary-600 opacity-100 dark:text-primary-300"
                      : "text-text-secondary opacity-65 hover:bg-bg-surface-2 hover:opacity-100",
                  ]}>
                  {icon(item.icon, 20)}
                </Tooltip>
              )}
            </For>
          </ul>
        </div>
        <div class="min-w-0 flex-1 overflow-y-auto p-3">{c.children}</div>
      </aside>
    );
  },
  SidebarPanel: (c) => (
    <div>
      <SidebarPanelHeader title={str(c.p("title"))} subtitle={opt(c.p("subtitle"))} badge={c.p("badge") == null || c.p("badge") === "" ? undefined : str(c.p("badge"))} />
      <ul class="[&>*:last-child_li]:border-b-0">{c.children}</ul>
    </div>
  ),
  SidebarListItem: (c) => (
    <SidebarListItem
      title={str(c.p("title"))}
      subtitle={opt(c.p("subtitle"))}
      icon={icon(c.p("icon"), 18)}
      isActive={c.p("active") === true}
      dimmed={c.p("dimmed") === true}
      onClick={() => c.emit("press")}
      actions={
        c.p("action") ? (
          <SidebarActionButton title={opt(c.p("actionTitle"))} onClick={() => c.emit("action")}>
            {icon(c.p("action"), 14)}
          </SidebarActionButton>
        ) : undefined
      }
    />
  ),
  SidebarEmptyState: (c) => (
    <div class="flex min-h-40 w-full select-none flex-col items-center justify-center gap-3 px-4 py-6 text-center">
      <EmptyMascotIcon size={72} class="text-text-tertiary" />
      <p class="text-sm text-text-tertiary">{str(c.p("message"))}</p>
    </div>
  ),
  Pills: (c) => (
    <Pills>
      <For each={Array.isArray(c.p("labels")) ? (c.p("labels") as unknown[]).map(str) : []}>{(label) => <PillsLabel title={label} />}</For>
    </Pills>
  ),
  InlineCitation: (c) => (
    <InlineCitation>
      <InlineCitationText>{str(c.p("text"))}</InlineCitationText>
      <InlineCitationCard>
        <InlineCitationCardTrigger sources={https(c.p("url")) ? [str(c.p("url"))] : []} />
        <InlineCitationCardBody>
          <div class="p-3.5">
            <InlineCitationSource title={c.p("title") == null ? undefined : str(c.p("title"))} url={https(c.p("url"))} description={c.p("description") == null ? undefined : str(c.p("description"))} />
          </div>
        </InlineCitationCardBody>
      </InlineCitationCard>
    </InlineCitation>
  ),
  DiffViewer: (c) => (
    <DiffViewer files={parseUnifiedDiff(str(c.p("diff")))} title={opt(c.p("title"))} baseRef={opt(c.p("baseRef"))} headRef={opt(c.p("headRef"))} initialLayout={c.p("layout") === "split" ? "split" : "unified"} />
  ),
  // Two or more panes side by side (or one above another) with a draggable divider between each. Each child is one pane.
  ResizableSplit: (c) => {
    const vertical = c.p("direction") === "vertical";
    const given = Array.isArray(c.p("sizes")) ? (c.p("sizes") as unknown[]).map(Number).filter((x) => Number.isFinite(x) && x > 0) : [];
    // sizes only count when there is one per pane; otherwise the panes share the space equally
    const center = c.p("align") === "center";
    const minSize = Math.max(Number(c.p("minSize") ?? 10) || 10, 1);
    const h = Math.min(Math.max(Number(c.p("height") ?? 320) || 320, 120), 1200);
    // the children can arrive after the first draw (the Rust-runtime host adds them one by one), so the panes follow the list
    const panes = () => {
      const parts = c.parts ?? [];
      const n = Math.max(parts.length, 1);
      const size = (i: number) => (given.length === n ? given[i] : 100 / n);
      const min = Math.min(minSize, 100 / n);
      return parts.flatMap((part, i) => [
        i > 0 ? <ResizableHandle withHandle /> : null,
        <ResizablePanel defaultSize={size(i)} minSize={min}>
          <div class={["h-full overflow-auto p-3", center ? "flex flex-col items-center justify-center text-center" : ""]}>{part}</div>
        </ResizablePanel>,
      ]);
    };
    return (
      <div class="agui-wide w-full overflow-hidden rounded-lg border border-border" style={{ height: `${h}px` }}>
        <ResizablePanelGroup direction={vertical ? "vertical" : "horizontal"}>
          {panes()}
        </ResizablePanelGroup>
      </div>
    );
  },
  Carousel: (c) => (
    <Carousel
      slides={rows(c.p("slides")).map((sl) => (
        <div class="flex min-h-48 flex-col items-center justify-center gap-2 p-6 text-center">
          <Show when={safePicture(sl.image)}>
            <img src={safePicture(sl.image)} alt={str(sl.alt)} class="max-h-48 rounded-lg object-cover" />
          </Show>
          <Show when={sl.title}>
            <h3 class="text-sm font-semibold text-text-primary">{str(sl.title)}</h3>
          </Show>
          <Show when={sl.text}>
            <p class="max-w-prose text-xs text-text-secondary">{str(sl.text)}</p>
          </Show>
        </div>
      ))}
      defaultIndex={num(c.p("defaultIndex"), 0)}
      loop={c.p("loop") !== false}
      autoPlay={c.p("autoPlay") === true}
      intervalMs={num(c.p("intervalMs"), 3500)}
      showArrows={c.p("showArrows") !== false}
      showDots={c.p("showDots") !== false}
      onSlideChange={(index) => c.emit("slideChange", { index })}
    />
  ),
  BottomNavbar: (c) => {
    const { value, send } = own(c, "value");
    return (
    <BottomNavbar
      items={rows(c.p("items")).map((it) => ({
        id: str(it.id),
        label: str(it.label),
        badge: it.badge == null ? undefined : (it.badge as string | number),
        icon: <span class="flex h-5 w-5 items-center justify-center rounded-full bg-bg-surface-3 text-[10px] font-semibold">{str(it.label).charAt(0).toUpperCase()}</span>,
      }))}
      value={opt(value())}
      floating={c.p("floating") === true}
      showLabels={c.p("showLabels") !== false}
      onChange={(id) => send("change", { value: id }, id)}
    />
    );
  },
  VirtualizedTable: (c) => {
    // the selected set holds ids as text: give the table each row's own key (a number id stays a number)
    const keysOf = (all: Record<string, unknown>[], picked: unknown[]) => {
      const want = new Set(picked.map(String));
      return all.map((r, i) => (r.id != null ? (r.id as string | number) : i)).filter((k) => want.has(String(k)));
    };
    const cols = () => rows(c.p("columns"));
    const data = () => rows(c.p("rows"));
    return (
      <VirtualizedTable
        data={data()}
        columns={cols().map((col) => ({ key: str(col.key), header: str(col.label ?? col.key), align: col.align === "right" ? "right" : col.align === "center" ? "center" : "left", sortable: col.sortable === true, sortValue: (r: Record<string, unknown>) => (typeof r[str(col.key)] === "number" ? (r[str(col.key)] as number) : str(r[str(col.key)])), cell: (r: Record<string, unknown>) => str(r[str(col.key)]) }))}
        getRowKey={(r, i) => (r.id != null ? (r.id as string | number) : i)}
        height={num(c.p("height"), 380)}
        rowHeight={num(c.p("rowHeight"), 42)}
        searchable={c.p("searchable") === true}
        selectable={c.p("selectable") === true}
        selectedKeys={Array.isArray(c.p("selected")) ? keysOf(data(), c.p("selected") as unknown[]) : undefined}
        showStats={c.p("showStats") !== false}
        emptyMessage={opt(c.p("emptyMessage"))}
        onRowClick={(_row, index) => c.emit("rowClick", { index })}
        onSelectionChange={(keys) => c.emit("select", { keys: keys.join(","), selected: keys.map(String) })}
      />
    );
  },
  Kanban: (c) => {
    const columns = () => rows(c.p("columns")).map((col, i) => ({ id: str(col.id), title: str(col.title), color: opt(col.color) ?? PALETTE[i % PALETTE.length] }));
    const cards = (): KanbanCard[] =>
      rows(c.p("cards")).map((k, i) => {
        const who = opt(k.assignee) ?? "";
        return { id: str(k.id), key: opt(k.key) ?? str(k.id), title: str(k.title), columnId: str(k.column), stream: opt(k.stream) ?? "General", completedDays: num(k.doneDays, 0), totalDays: num(k.totalDays, 0), targetDate: opt(k.due) ?? "", assignee: { name: who, initials: initials(who), color: PALETTE[i % PALETTE.length] } };
      });
    return <Kanban columns={columns()} cards={cards()} onCardMove={(id, column, from) => c.emit("move", { id, column, from })} />;
  },
  Highlighter: (c) => {
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = () => str(c.p("text")).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
    return <Highlighter initialHtml={html()} initialColor={(opt(c.p("color")) as "blue") ?? "amber"} alwaysShowToolbar={c.p("alwaysShowToolbar") === true} onAskAi={(text) => c.emit("askAi", { text })} />;
  },
  PromptInput: (c) => {
    const [text, setText] = createSignal("");
    const status = () => (["ready", "submitted", "streaming", "error"].includes(str(c.p("status"))) ? (str(c.p("status")) as "ready") : "ready");
    return (
      <PromptInput
        disabled={c.p("disabled") === true}
        onSubmit={() => {
          // the textarea is controlled by this signal, so the library's own copy of the text stays empty
          const t = text().trim();
          if (!t) return;
          c.emit("submit", { text: t });
          setText("");
        }}
      >
        <PromptInputBody>
          <PromptInputTextarea value={text()} onChange={setText} placeholder={opt(c.p("placeholder")) ?? "Ask anything..."} disabled={c.p("disabled") === true} />
        </PromptInputBody>
        <PromptInputFooter>
          <PromptInputTools />
          <PromptInputSubmit status={status()} onStop={() => c.emit("stop")} />
        </PromptInputFooter>
      </PromptInput>
    );
  },
  Canvas: (c) => (
    <Canvas
      initialNodes={rows(c.p("nodes")).map((n) => ({ id: str(n.id), kind: n.kind === "circle" || n.kind === "sticky" ? n.kind : "rect", x: num(n.x, 0), y: num(n.y, 0), width: 140, height: 56, label: str(n.label), color: opt(n.color) ?? "#3b82f6" }))}
      initialEdges={rows(c.p("edges")).map((e, i) => ({ id: `e${i + 1}`, from: str(e.from), to: str(e.to), label: opt(e.label) }))}
      height={Math.max(360, num(c.p("height"), 480))}
      showGrid={c.p("showGrid") !== false}
      snapToGrid={c.p("snapToGrid") === true}
      showMiniMap={c.p("showMiniMap") === true}
      onExport={(json) => c.emit("export", { json })}
    />
  ),
  Toast: (c) => {
    const positions = ["top-left", "top-right", "top-center", "bottom-left", "bottom-right", "bottom-center"];
    const position = (positions.includes(str(c.p("position"))) ? str(c.p("position")) : "top-right") as SoonerPosition;
    const { triggerSooner, SoonerComponent } = createSooner(position);
    createEffect(
      () => c.p("open") === true,
      (open) => {
        if (!open) return;
        const ms = Math.max(500, num(c.p("durationMs"), 3000));
        const variant = (["default", "success", "error", "warning", "info"].includes(str(c.p("variant"))) ? str(c.p("variant")) : "default") as "default";
        triggerSooner(str(c.p("message")), variant, ms);
        const t = setTimeout(() => c.emit("close"), ms);
        return () => clearTimeout(t);
      },
    );
    return <SoonerComponent />;
  },
  HorizontalSlider: (c) => {
    const GAPS: Record<string, number> = { sm: 8, md: 12, lg: 20 };
    const gap = () => GAPS[str(c.p("gap"))] ?? 12;
    const width = () => num(c.p("itemWidth"), 240);
    return (
      <HorizontalSlider.Root variant="scroll" layout="inline" gap={gap()} itemWidth={width()} showNavigation={(["auto", "always", "never"].includes(str(c.p("showNavigation"))) ? str(c.p("showNavigation")) : "auto") as "auto"}>
        <HorizontalSlider.Viewport ariaLabel="Scrollable row">
          {/* a grid with fixed-width columns: the children sit side by side whatever their own width, and the row scrolls */}
          <HorizontalSlider.Track style={{ display: "grid", "grid-auto-flow": "column", "grid-auto-columns": `${width()}px`, gap: `${gap()}px` }}>{c.children}</HorizontalSlider.Track>
        </HorizontalSlider.Viewport>
      </HorizontalSlider.Root>
    );
  },
  FileUpload: (c) => {
    const { value: files, send } = own(c, "files");
    const without = (id: string) => rows(files()).filter((f) => str(f.id) !== id);
    return (
    <FileUpload
      title={opt(c.p("title"))}
      subtitle={opt(c.p("subtitle"))}
      maxSizeLabel={opt(c.p("maxSizeLabel"))}
      accept={opt(c.p("accept"))}
      multiple={c.p("multiple") !== false}
      disabled={c.p("disabled") === true}
      files={rows(files()).map((f) => ({ id: str(f.id), name: str(f.name), badge: opt(f.badge), sizeBytes: num(f.sizeBytes, 0), progress: typeof f.progress === "number" ? f.progress : undefined, uploadedBytes: typeof f.progress === "number" ? Math.round((num(f.sizeBytes, 0) * f.progress) / 100) : undefined, status: f.status === "uploading" || f.status === "error" ? f.status : "done" }))}
      onFilesAdded={(added) => send("add", { count: added.length, names: added.map((f) => f.name).join(", "), files: added.map((f) => f.name), first: { name: added[0]?.name ?? "", size: added[0]?.size ?? 0 } }, [...rows(files()), ...added.map((f, n) => ({ id: `own-${rows(files()).length + n}-${f.name}`, name: f.name, sizeBytes: f.size, status: "done" }))], true)}
      onRemoveFile={(id) => send("remove", { id }, without(id), true)}
      onCancelFile={(id) => send("cancel", { id }, without(id), true)}
    />
    );
  },
};
