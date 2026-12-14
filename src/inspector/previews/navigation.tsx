import { createSignal, For } from "solid-js";
import { Accordion, AccordionItem } from "../../components/_common/accordion";
import { Breadcrumb } from "../../components/_common/breadcrumb";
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
