import { createSignal, For } from "solid-js";
import { Accordion, AccordionItem } from "../../components/_common/accordion";
import { BottomNavbar, type BottomNavbarItem } from "../../components/_common/bottomNavbar";
import { Breadcrumb } from "../../components/_common/breadcrumb";
import { Carousel } from "../../components/_common/carousel";
import { Expand, ExpandContent, ExpandTrigger } from "../../components/_common/expand";
import { FileTree, type FileTreeNode } from "../../components/_common/fileTree";
import { HorizontalSlider } from "../../components/_common/horizontalSlider";
import {
  Stepper,
  StepperContent,
  StepperItem,
  StepperList,
  StepperNav,
} from "../../components/_common/stepper";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/_common/tabs";
import { ContainerIcon } from "../../components/_icons/container";
import { HomeIcon } from "../../components/_icons/home";
import { LayersIcon } from "../../components/_icons/layers";
import { NetworkIcons } from "../../components/_icons/network";
import { VolumeIcon } from "../../components/_icons/volume";
import { notifySooner } from "../sooner";

export function TabsPreview() {
  return (
    <div class="flex flex-col gap-6">
      <div>
        <p class="mb-2 text-xs font-medium uppercase tracking-wider text-text-tertiary">
          Horizontal Slider Tabs
        </p>
        <Tabs defaultValue="overview">
          <TabsList
            style="gap-1 rounded-lg border border-border bg-bg-surface-2 p-1 w-fit"
            indicatorStyle="bg-primary-600 rounded-md"
          >
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>
          <TabsContent
            value="overview"
            style="mt-3 rounded-lg border border-border-subtle bg-bg-base p-3.5 text-xs text-text-secondary"
          >
            Sliding indicator updates automatically using ResizeObserver.
          </TabsContent>
          <TabsContent
            value="metrics"
            style="mt-3 rounded-lg border border-border-subtle bg-bg-base p-3.5 text-xs text-text-secondary"
          >
            CPU: 14.2% · Memory: 248 MB · Network I/O: 1.4 MB/s
          </TabsContent>
          <TabsContent
            value="logs"
            style="mt-3 rounded-lg border border-border-subtle bg-bg-base p-3.5 font-mono text-xs text-success-subtle-text"
          >
            [18:10:02] Server listening on :3000
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export function AccordionPreview() {
  return (
    <div class="flex flex-col gap-3">
      <p class="text-xs text-text-secondary">
        Grouped with <span class="font-mono text-text-primary">group="inspector-faq"</span> with
        height and chevron microanimations.
      </p>
      <Accordion group="inspector-faq">
        <AccordionItem title="What powers the exclusive group?" open>
          <p class="text-xs leading-relaxed text-text-secondary">
            Each item renders a native <code>&lt;details name=&#123;ctx?.group&#125;&gt;</code>{" "}
            element shared via AccordionContext.
          </p>
        </AccordionItem>
        <AccordionItem title="How is open/close motion handled?">
          <p class="text-xs leading-relaxed text-text-secondary">
            Motion animates height, subtle opacity reveal, and spring chevron rotation while keeping
            native disclosure semantics intact.
          </p>
        </AccordionItem>
        <AccordionItem title="Can an item start expanded?">
          <p class="text-xs leading-relaxed text-text-secondary">
            Pass <code>open</code> to any <code>&lt;AccordionItem&gt;</code>.
          </p>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

export function ExpandPreview() {
  return (
    <Expand>
      <ExpandTrigger style="rounded-md border border-border bg-bg-surface-2 px-3 py-2 text-text-primary hover:bg-bg-surface-3">
        Expand Container Metadata ▾
      </ExpandTrigger>
      <ExpandContent style="mt-2 rounded-lg border border-border bg-bg-base p-3.5 text-xs text-text-secondary">
        <div class="space-y-1 font-mono">
          <div>ID: 9f4c8b1e23a0</div>
          <div>Image: ghcr.io/solidjs/solid-ui:latest</div>
          <div>Created: just now</div>
        </div>
      </ExpandContent>
    </Expand>
  );
}

export function BreadcrumbPreview() {
  return (
    <div class="flex flex-col gap-4">
      <div class="rounded-lg border border-border bg-bg-base p-3.5">
        <p class="mb-2 text-[11px] uppercase tracking-wider text-text-tertiary">
          Custom items
        </p>
        <Breadcrumb
          items={[
            { title: "Home", href: "/", icon: HomeIcon, clickable: true },
            { title: "Containers", href: "/components/sidebar", icon: ContainerIcon, clickable: true },
            { title: "Inspect", href: "/components/breadcrumb", icon: LayersIcon, clickable: false },
          ]}
        />
      </div>

      <div class="rounded-lg border border-border bg-bg-base p-3.5">
        <p class="mb-2 text-[11px] uppercase tracking-wider text-text-tertiary">
          Auto-derived from current URL
        </p>
        <Breadcrumb />
      </div>
    </div>
  );
}

export function StepperPreview() {
  const [savedMessage, setSavedMessage] = createSignal("");
  const [orientation, setOrientation] = createSignal<"horizontal" | "vertical">("horizontal");

  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <span class="text-xs text-text-secondary">Orientation:</span>
        <For each={["horizontal", "vertical"] as const}>
          {(dir) => (
            <button
              type="button"
              onClick={() => setOrientation(dir)}
              class={[
                "rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                orientation() === dir
                  ? "border-primary-600 bg-primary-600 text-white"
                  : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
              ]}
            >
              {dir}
            </button>
          )}
        </For>
      </div>

      <div class="rounded-lg border border-border bg-bg-base p-4 text-text-primary">
        <Stepper
          defaultValue="source"
          orientation={orientation()}
          onSave={() => {
            setSavedMessage("Configuration saved!");
            notifySooner("Configuration saved!", "success", 2400);
          }}
        >
          <StepperList style="w-full">
            <StepperItem value="source" label="Source" />
            <StepperItem value="network" label="Network" />
            <StepperItem value="review" label="Review" />
          </StepperList>

          <StepperContent value="source" style="mt-4 rounded bg-bg-surface-2 p-3 text-xs text-text-secondary">
            Step 1: Select container image and tag.
          </StepperContent>
          <StepperContent value="network" style="mt-4 rounded bg-bg-surface-2 p-3 text-xs text-text-secondary">
            Step 2: Configure exposed ports and bridge network.
          </StepperContent>
          <StepperContent value="review" style="mt-4 rounded bg-bg-surface-2 p-3 text-xs text-text-secondary">
            Step 3: Review deployment summary and save.
          </StepperContent>

          <StepperNav />
        </Stepper>
      </div>
      {savedMessage() && (
        <p class="text-xs text-success-subtle-text">{savedMessage()}</p>
      )}
    </div>
  );
}

const SLIDER_CARDS = [
  { id: "gateway", title: "api-gateway", meta: "14ms p95" },
  { id: "worker", title: "worker-pool", meta: "8 active" },
  { id: "postgres", title: "postgres-primary", meta: "128 GB" },
  { id: "redis", title: "redis-cache", meta: "99.4% hit" },
  { id: "metrics", title: "otel-collector", meta: "2.1k/s" },
];

export function HorizontalSliderPreview() {
  return (
    <div class="flex flex-col gap-5">
      <div>
        <p class="mb-2 text-xs font-medium text-text-secondary">
          Slide variant with inline controls
        </p>
        <HorizontalSlider.Root
          variant="slide"
          layout="inline"
          itemCount={SLIDER_CARDS.length}
          itemsPerView={2}
          itemWidth={180}
          gap={10}
        >
          <HorizontalSlider.Viewport ariaLabel="Service cards">
            <HorizontalSlider.Track class="gap-2.5">
              <For each={SLIDER_CARDS}>
                {(card) => (
                  <div class="w-[180px] shrink-0 rounded-md border border-border bg-bg-surface-2 p-3">
                    <p class="font-mono text-xs font-medium text-text-primary">{card.title}</p>
                    <p class="mt-1 text-[11px] text-text-tertiary">{card.meta}</p>
                  </div>
                )}
              </For>
            </HorizontalSlider.Track>
          </HorizontalSlider.Viewport>
        </HorizontalSlider.Root>
      </div>
    </div>
  );
}

const SAMPLE_FILE_TREE: FileTreeNode[] = [
  {
    id: "src",
    name: "src",
    type: "folder",
    children: [
      {
        id: "components",
        name: "components",
        type: "folder",
        badge: "3",
        children: [
          { id: "button", name: "button.tsx", type: "file" },
          { id: "drawer", name: "drawer.tsx", type: "file" },
          { id: "fileTree", name: "fileTree.tsx", type: "file" },
        ],
      },
      {
        id: "styles",
        name: "styles",
        type: "folder",
        children: [
          { id: "theme", name: "theme.css", type: "file" },
          { id: "base", name: "base.css", type: "file" },
        ],
      },
      { id: "app", name: "App.tsx", type: "file" },
    ],
  },
  { id: "pkg", name: "package.json", type: "file" },
  { id: "readme", name: "README.md", type: "file" },
];

export function FileTreePreview() {
  const [expanded, setExpanded] = createSignal<string[]>(["src", "components"]);
  const [selectedName, setSelectedName] = createSignal("fileTree.tsx");

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded(["src", "components", "styles"])}
            class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setExpanded([])}
            class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Collapse All
          </button>
        </div>
        <span class="font-mono text-xs text-text-secondary">
          Selected: <span class="text-text-primary">{selectedName()}</span>
        </span>
      </div>

      <FileTree
        nodes={SAMPLE_FILE_TREE}
        expandedIds={expanded()}
        onExpandedChange={setExpanded}
        defaultSelectedId="fileTree"
        onSelect={(node) => setSelectedName(node.name)}
      />
    </div>
  );
}

export function BottomNavbarPreview() {
  const [active, setActive] = createSignal<"containers" | "images" | "volumes" | "networks">(
    "containers"
  );
  const [showLabels, setShowLabels] = createSignal(false);
  const [floating, setFloating] = createSignal(false);

  const items: BottomNavbarItem[] = [
    { id: "containers", label: "Containers", icon: <ContainerIcon size={17} /> },
    { id: "images", label: "Images", icon: <LayersIcon size={17} /> },
    { id: "volumes", label: "Volumes", icon: <VolumeIcon size={17} /> },
    { id: "networks", label: "Networks", icon: <NetworkIcons size={17} /> },
  ];

  const tabData: Record<
    "containers" | "images" | "volumes" | "networks",
    { title: string; subtitle: string; rows: { name: string; meta: string; status: string }[] }
  > = {
    containers: {
      title: "Containers",
      subtitle: "3 running workloads",
      rows: [
        { name: "solidui-web", meta: "port 3000 · 42 MB", status: "Running" },
        { name: "mcp-server", meta: "stdio · 18 MB", status: "Running" },
        { name: "wasm-worker", meta: "64 KB linear", status: "Idle" },
      ],
    },
    images: {
      title: "Images",
      subtitle: "Local OCI registry",
      rows: [
        { name: "oven/bun:1.2", meta: "98 MB · arm64", status: "Cached" },
        { name: "node:22-alpine", meta: "52 MB · arm64", status: "Cached" },
        { name: "nginx:1.27", meta: "19 MB · arm64", status: "Ready" },
      ],
    },
    volumes: {
      title: "Volumes",
      subtitle: "Persistent mounts",
      rows: [
        { name: "solidui_dist", meta: "/dist/client · 94 routes", status: "Mounted" },
        { name: "pwa_cache_v2", meta: "/sw.js · offline", status: "Active" },
      ],
    },
    networks: {
      title: "Networks",
      subtitle: "Virtual bridges",
      rows: [
        { name: "solidui_net", meta: "172.18.0.0/16", status: "Bridge" },
        { name: "host_loopback", meta: "127.0.0.1", status: "Local" },
      ],
    },
  };

  const currentTab = () => tabData[active()];

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            class="rounded-md border border-border bg-bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {showLabels() ? "Icon-Only Dock" : "Show Labels"}
          </button>
          <button
            type="button"
            onClick={() => setFloating((v) => !v)}
            class={[
              "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
              floating()
                ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
                : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
            ]}
          >
            {floating() ? "Floating (Portaled)" : "Pin to Viewport Bottom"}
          </button>
        </div>
        <span class="font-mono text-xs text-text-secondary">
          Active: <span class="text-text-primary">{active()}</span>
        </span>
      </div>

      {/* Mobile Device Viewport Frame */}
      <div class="mx-auto flex h-[580px] w-full max-w-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-border-strong bg-bg-base shadow-lg">
        <div class="flex items-center justify-between border-b border-border-subtle bg-bg-surface px-4 py-2.5">
          <div>
            <div class="text-xs font-semibold text-text-primary">{currentTab().title}</div>
            <div class="text-[10px] text-text-tertiary">{currentTab().subtitle}</div>
          </div>
          <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-text-secondary">
            {currentTab().rows.length}
          </span>
        </div>

        <div class="flex-1 space-y-2 overflow-y-auto p-3.5">
          <For each={currentTab().rows}>
            {(row) => (
              <div class="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-surface p-2.5">
                <div class="min-w-0">
                  <div class="truncate font-mono text-xs font-medium text-text-primary">
                    {row.name}
                  </div>
                  <div class="truncate text-[10px] text-text-tertiary">{row.meta}</div>
                </div>
                <span class="shrink-0 rounded-full border border-success-subtle-border bg-success-subtle-bg px-2 py-0.5 font-mono text-[9px] font-medium text-success-subtle-text">
                  {row.status}
                </span>
              </div>
            )}
          </For>
        </div>

        <div class="flex justify-center border-t border-border-subtle bg-bg-surface/60 px-3 py-3">
          <BottomNavbar
            items={items}
            value={active()}
            onChange={(id) =>
              setActive(id as "containers" | "images" | "volumes" | "networks")
            }
            showLabels={showLabels()}
            floating={floating()}
          />
        </div>
      </div>
    </div>
  );
}

export function CarouselPreview() {
  const [autoPlay, setAutoPlay] = createSignal(false);
  const [slideIdx, setSlideIdx] = createSignal(0);

  const slides = [
    <div class="flex h-48 flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-primary-500/15 via-bg-surface to-bg-surface-2 p-6 text-center">
      <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-2.5 py-0.5 font-mono text-[10px] font-semibold text-primary-600 dark:text-primary-300">
        Slide 01
      </span>
      <h3 class="mt-1 text-base font-semibold text-text-primary">Fine-Grained Solid 2.0</h3>
      <p class="max-w-xs text-xs text-text-secondary">
        Zero virtual DOM diffing with microtask-batched reactive signals.
      </p>
    </div>,
    <div class="flex h-48 flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-success-500/15 via-bg-surface to-bg-surface-2 p-6 text-center">
      <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-2.5 py-0.5 font-mono text-[10px] font-semibold text-success-subtle-text">
        Slide 02
      </span>
      <h3 class="mt-1 text-base font-semibold text-text-primary">Native WebAssembly &amp; AI</h3>
      <p class="max-w-xs text-xs text-text-secondary">
        Streaming Wasm compute modules paired with composable AI UI elements.
      </p>
    </div>,
    <div class="flex h-48 flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-info-500/15 via-bg-surface to-bg-surface-2 p-6 text-center">
      <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-2.5 py-0.5 font-mono text-[10px] font-semibold text-info-subtle-text">
        Slide 03
      </span>
      <h3 class="mt-1 text-base font-semibold text-text-primary">Static Markdown &amp; SSG</h3>
      <p class="max-w-xs text-xs text-text-secondary">
        Prerendered HTML routes for instant FCP, LCP, and offline PWA caching.
      </p>
    </div>,
  ];

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          class={[
            "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer",
            autoPlay()
              ? "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300"
              : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
          ]}
        >
          {autoPlay() ? "AutoPlay: On" : "Enable AutoPlay"}
        </button>
        <span class="font-mono text-xs text-text-secondary">
          Slide {slideIdx() + 1} / {slides.length}
        </span>
      </div>

      <Carousel
        slides={slides}
        autoPlay={autoPlay()}
        intervalMs={2600}
        onSlideChange={setSlideIdx}
      />
    </div>
  );
}
