import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import { createClipboard } from "../../reactive/createClipboard";
import { _CN } from "../../utils/cn";
import { Activity, type ActivityItem } from "../../components/_common/activity";
import { Avatar } from "../../components/_common/avatar";
import { Button } from "../../components/_common/button";
import { CodeBlock } from "../../components/_common/codeBlock";
import { Copyable } from "../../components/_common/copyable";
import { DetailEmptyState, EmptyState, NotFoundState } from "../../components/_common/emptyState";
import { AppErrorBoundary } from "../../components/_common/errorBoundary";
import {
  Image,
  type ImageAspectRatio,
  type ImageCaptionAlign,
  type ImageFit,
} from "../../components/_common/image";
import {
  InlineCitation,
  InlineCitationCard,
  InlineCitationCardBody,
  InlineCitationCardTrigger,
  InlineCitationCarousel,
  InlineCitationCarouselContent,
  InlineCitationCarouselHeader,
  InlineCitationCarouselIndex,
  InlineCitationCarouselItem,
  InlineCitationCarouselNext,
  InlineCitationCarouselPrev,
  InlineCitationQuote,
  InlineCitationSource,
  InlineCitationText,
} from "../../components/_common/inlineCitation";
import { SolidLoader } from "../../components/_common/loader";
import { Pills, PillsLabel } from "../../components/_common/pills";
import { Progress, type ProgressSize, type ProgressVariant } from "../../components/_common/progress";
import {
  VirtualizedTable,
  type VirtualizedTableColumn,
} from "../../components/_common/virtualizedTable";
import {
  DashboardSkeleton,
  ProfileSettingsSkeleton,
  SidebarPanelSkeleton,
  Skeleton,
  TableSkeleton,
} from "../../components/_common/skeleton";
import { Spinner } from "../../components/_common/spinner";
import {
  UNICODE_SPINNER_CATEGORIES,
  UNICODE_SPINNER_FRAMES,
  UnicodeSpinner,
  type UnicodeSpinnerName,
} from "../../components/_common/unicodeSpinner";
import {
  ContainerStatus,
  StatusDot,
  StatusLabel,
} from "../../components/_common/statusDot";
import {
  Table,
  TableBody,
  TableHeader,
  TablePagination,
} from "../../components/_common/table";
import { createTableStore } from "../../components/_common/table/store";
import { WithLoader } from "../../components/_hocs/loader/withLoader";
import { EmptyMascotIcon } from "../../components/_icons/emptyMascot";

export function TablePreview() {
  const [clickedRow, setClickedRow] = createSignal<string>("None");
  const table = createTableStore(
    [
      { id: 1, name: "api-gateway", image: "nginx:alpine", status: "Running" },
      { id: 2, name: "auth-service", image: "node:22-slim", status: "Running" },
      { id: 3, name: "redis-cache", image: "redis:7-alpine", status: "Paused" },
      { id: 4, name: "worker-queue", image: "python:3.12", status: "Exited" },
      { id: 5, name: "metrics-agent", image: "prom/node", status: "Running" },
      { id: 6, name: "postgres-db", image: "postgres:16", status: "Running" },
    ],
    [
      { key: "name", label: "Name", isSortable: true },
      { key: "image", label: "Image", isSortable: true },
      { key: "status", label: "Status" },
    ]
  );

  return (
    <div class="flex flex-col gap-3">
      <div class="overflow-x-auto rounded-lg border border-border bg-bg-base p-2 text-text-primary">
        <Table
          table={table}
          isSelectable
          isPagination
          onRowClick={(row) => setClickedRow(row.name)}
        >
          <TableHeader />
          <TableBody />
          <TablePagination />
        </Table>
      </div>
      <p class="text-xs text-text-secondary">
        Last clicked row: <span class="font-mono text-text-primary">{clickedRow()}</span>
      </p>
    </div>
  );
}

export function PillsPreview() {
  return (
    <div class="flex flex-col gap-3">
      <Pills>
        <PillsLabel title="solid-js" />
        <PillsLabel title="tailwindcss" />
        <PillsLabel title="typescript" />
        <PillsLabel title="vite" />
        <PillsLabel title="docker" />
        <PillsLabel title="production" />
      </Pills>
      <p class="text-xs text-text-tertiary">
        Colors are deterministically hashed from each label string.
      </p>
    </div>
  );
}

export function CodeBlockPreview() {
  return (
    <div class="flex w-full flex-col gap-3">
      <CodeBlock title="agui.json" language="json" code={'{\n  "name": "my-app",\n  "pages": 3,\n  "live": true\n}'} />
      <CodeBlock language="sh" code={"agui init my-app\ncd my-app && agui dev"} />
    </div>
  );
}

export function CopyablePreview() {
  return (
    <div class="flex flex-col gap-3">
      <div class="rounded-lg border border-border bg-bg-base p-3.5">
        <p class="mb-1 text-[11px] text-text-tertiary">Always visible icon at end</p>
        <Copyable
          value="bunx skills@latest add emilkowalski/skills"
          iconPosition="end"
          showOnHover={false}
          textClass="font-mono text-xs text-primary-600 dark:text-primary-300 truncate"
        />
      </div>

      <div class="rounded-lg border border-border bg-bg-base p-3.5">
        <p class="mb-1 text-[11px] text-text-tertiary">Hover reveal + click whole row</p>
        <Copyable
          value="sha256:9f4c8b1e23a0491e882b1234"
          display="9f4c8b1e23a0"
          copyOnRowClick
          textClass="font-mono text-xs text-text-primary"
        />
      </div>
    </div>
  );
}

export function StatusDotPreview() {
  const statuses = [
    ContainerStatus.RUNNING,
    ContainerStatus.CREATED,
    ContainerStatus.PAUSED,
    ContainerStatus.RESTARTING,
    ContainerStatus.REMOVING,
    ContainerStatus.EXITED,
    ContainerStatus.DEAD,
  ];

  return (
    <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      <For each={statuses}>
        {(status) => (
          <div class="flex items-center gap-2.5 rounded-lg border border-border bg-bg-base px-3 py-2.5 text-xs">
            <StatusDot status={status} />
            <StatusLabel status={status} />
          </div>
        )}
      </For>
    </div>
  );
}

export function SpinnerPreview() {
  return (
    <div class="flex flex-wrap items-center gap-6 py-2">
      <div class="flex flex-col items-center gap-2">
        <Spinner size={14} />
        <span class="font-mono text-[11px] text-text-tertiary">14px</span>
      </div>
      <div class="flex flex-col items-center gap-2">
        <Spinner size={22} class="text-primary-400" />
        <span class="font-mono text-[11px] text-text-tertiary">22px</span>
      </div>
      <div class="flex flex-col items-center gap-2">
        <Spinner size={30} class="text-success-500" strokeWidth={2.5} />
        <span class="font-mono text-[11px] text-text-tertiary">30px</span>
      </div>
    </div>
  );
}

function UnicodeSpinnerGalleryCard(props: { name: UnicodeSpinnerName }) {
  const { copy } = createClipboard(1500);
  const [framesOpen, setFramesOpen] = createSignal(false);
  const frameSet = () => UNICODE_SPINNER_FRAMES[props.name];

  return (
    <div class="flex flex-col items-center gap-3 rounded-2xl border border-border bg-bg-surface p-5 text-center">
      <div class="flex h-14 items-center justify-center">
        <UnicodeSpinner name={props.name} size={30} class="text-text-primary" />
      </div>

      <div>
        <div class="font-mono text-sm font-semibold text-text-primary">{props.name}</div>
        <div class="mt-0.5 font-mono text-[11px] text-text-tertiary">
          {frameSet().frames.length} frames · {frameSet().interval}ms
        </div>
      </div>

      <div class="flex w-full items-center gap-2">
        <button
          type="button"
          onClick={() => copy(`<UnicodeSpinner name="${props.name}" />`, undefined, `Copied ${props.name} tag`)}
          class="flex-1 cursor-pointer whitespace-nowrap rounded-md bg-bg-surface-2 px-2 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-bg-surface-3"
        >
          Copy tag
        </button>
        <button
          type="button"
          onClick={() => setFramesOpen((v) => !v)}
          class={_CN(
            "flex-1 cursor-pointer whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
            framesOpen()
              ? "bg-text-primary text-bg-base"
              : "bg-bg-surface-2 text-text-primary hover:bg-bg-surface-3"
          )}
        >
          Frames
        </button>
      </div>

      <Show when={framesOpen()}>
        <div class="w-full rounded-lg border border-border-subtle bg-bg-surface-2/60 p-2.5">
          <div class="flex flex-wrap justify-center gap-1">
            <For each={frameSet().frames}>
              {(f) => (
                <span class="min-w-[1.5em] rounded bg-bg-surface-3 px-1.5 py-0.5 font-mono text-[11px] text-text-secondary">
                  {f}
                </span>
              )}
            </For>
          </div>
          <button
            type="button"
            onClick={() => copy(JSON.stringify(frameSet().frames), undefined, `Copied ${props.name} frames`)}
            class="mt-2 w-full cursor-pointer rounded-md bg-bg-surface-3 py-1 font-mono text-[10px] text-text-secondary transition-colors hover:bg-bg-surface-2"
          >
            Copy frames JSON
          </button>
        </div>
      </Show>
    </div>
  );
}

export function UnicodeSpinnerPreview() {
  const filters = createMemo(() => [
    { label: "All", names: UNICODE_SPINNER_CATEGORIES.flatMap((c) => c.names) },
    ...UNICODE_SPINNER_CATEGORIES,
  ]);
  const [activeFilter, setActiveFilter] = createSignal("All");
  const activeNames = createMemo(
    () => filters().find((f) => f.label === activeFilter())?.names ?? []
  );

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        <For each={filters()}>
          {(f) => (
            <button
              type="button"
              onClick={() => setActiveFilter(f.label)}
              class={_CN(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                activeFilter() === f.label
                  ? "border-text-primary bg-text-primary text-bg-base"
                  : "border-border text-text-secondary hover:bg-bg-surface-2"
              )}
            >
              {f.label}
              <span class="opacity-60">{f.names.length}</span>
            </button>
          )}
        </For>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <For each={activeNames()}>{(name) => <UnicodeSpinnerGalleryCard name={name} />}</For>
      </div>
    </div>
  );
}

export function LoaderPreview() {
  return (
    <div class="flex flex-col items-center justify-center rounded-lg border border-border bg-bg-base py-6">
      <SolidLoader size={48} label="Syncing component state..." />
    </div>
  );
}

export function SkeletonPreview() {
  const [preset, setPreset] = createSignal<"primitives" | "sidebar" | "table" | "dashboard" | "profile">("primitives");

  return (
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-wrap gap-1.5">
        <For
          each={[
            { id: "primitives", label: "Primitives" },
            { id: "sidebar", label: "Sidebar" },
            { id: "table", label: "Table" },
            { id: "dashboard", label: "Dashboard" },
            { id: "profile", label: "Profile" },
          ] as const}
        >
          {(tab) => (
            <Button
              variant={preset() === tab.id ? "primary" : "secondary"}
              size="sm"
              onClick={() => setPreset(tab.id)}
            >
              {tab.label}
            </Button>
          )}
        </For>
      </div>

      <Switch>
        <Match when={preset() === "primitives"}>
          <Skeleton.Root class="space-y-3 rounded-lg border border-border bg-bg-surface p-4">
            <div class="flex items-center gap-3">
              <Skeleton.Circle size="h-10 w-10" />
              <div class="flex-1 space-y-2">
                <Skeleton.Text width="1/2" lineClass="h-3.5" />
                <Skeleton.Text width="1/3" lineClass="h-2.5" />
              </div>
              <Skeleton.Pill width="w-16" />
            </div>
            <Skeleton.Text lines={3} width="full" />
            <Skeleton.Box class="h-16 w-full" />
          </Skeleton.Root>
        </Match>
        <Match when={preset() === "sidebar"}>
          <SidebarPanelSkeleton rows={4} />
        </Match>
        <Match when={preset() === "table"}>
          <TableSkeleton rows={3} columns={3} selectable />
        </Match>
        <Match when={preset() === "dashboard"}>
          <DashboardSkeleton />
        </Match>
        <Match when={preset() === "profile"}>
          <ProfileSettingsSkeleton fieldCount={2} showLogoUpload />
        </Match>
      </Switch>
    </div>
  );
}

export function EmptyStatePreview() {
  return (
    <div class="flex flex-col gap-4">
      <EmptyState
        title="No deployments yet"
        description="Push your first container image or trigger a workflow to inspect build status."
      />
      <div class="rounded-lg border border-border bg-bg-base py-6">
        <DetailEmptyState
          icon={<EmptyMascotIcon size={56} />}
          message="No container selected yet."
        />
      </div>
      <div class="rounded-lg border border-border bg-bg-base py-4">
        <NotFoundState
          title="Resource Missing"
          message="The requested item could not be found."
          actionLabel="Back to Overview"
          actionTo="/"
        />
      </div>
    </div>
  );
}

export function AvatarPreview() {
  const [shape, setShape] = createSignal<"circle" | "rounded" | "square">("circle");
  const shapes: { value: "circle" | "rounded" | "square"; label: string }[] = [
    { value: "circle", label: "Circle" },
    { value: "rounded", label: "Rounded" },
    { value: "square", label: "Square" },
  ];

  return (
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-1.5">
        <For each={shapes}>
          {(item) => (
            <Button
              size="sm"
              variant={shape() === item.value ? "secondary" : "ghost"}
              onClick={() => setShape(item.value)}
            >
              {item.label}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <Avatar.Root shape={shape()}>
          <Avatar.Container>
            <Avatar.Fallback text="Shekhar Sharma" />
            <Avatar.Badge />
          </Avatar.Container>
        </Avatar.Root>

        <Avatar.Root shape={shape()}>
          <Avatar.Container>
            <Avatar.Fallback text="Solid UI" />
          </Avatar.Container>
        </Avatar.Root>

        <Avatar.Root shape={shape()}>
          <Avatar.Container>
            <Avatar.Fallback text="Beacon Ops" />
            <Avatar.Badge />
          </Avatar.Container>
        </Avatar.Root>
      </div>

      <Avatar.Group>
        <Avatar.Root shape={shape()}>
          <Avatar.Container style="ring-2 ring-bg-surface">
            <Avatar.Fallback text="Alex Chen" />
          </Avatar.Container>
        </Avatar.Root>
        <Avatar.Root shape={shape()}>
          <Avatar.Container style="ring-2 ring-bg-surface">
            <Avatar.Fallback text="Maya Rao" />
          </Avatar.Container>
        </Avatar.Root>
        <Avatar.Root shape={shape()}>
          <Avatar.Container style="ring-2 ring-bg-surface">
            <Avatar.Fallback text="Liam Kim" />
          </Avatar.Container>
        </Avatar.Root>
        <Avatar.GroupCount shape={shape()}>+4</Avatar.GroupCount>
      </Avatar.Group>

      <div class="flex flex-wrap items-center gap-4 border-t border-border/60 pt-4">
        <div class="flex items-center gap-2">
          <Avatar.Root shape="circle">
            <Avatar.Container>
              <Avatar.Fallback text="Circle" />
            </Avatar.Container>
          </Avatar.Root>
          <span class="text-xs text-text-secondary">circle</span>
        </div>
        <div class="flex items-center gap-2">
          <Avatar.Root shape="rounded">
            <Avatar.Container>
              <Avatar.Fallback text="Rounded" />
            </Avatar.Container>
          </Avatar.Root>
          <span class="text-xs text-text-secondary">rounded</span>
        </div>
        <div class="flex items-center gap-2">
          <Avatar.Root shape="square">
            <Avatar.Container>
              <Avatar.Fallback text="Square" />
            </Avatar.Container>
          </Avatar.Root>
          <span class="text-xs text-text-secondary">square</span>
        </div>
      </div>
    </div>
  );
}

export function ActivityPreview() {
  const [items, setItems] = createSignal<ActivityItem[]>([
    {
      id: "1",
      type: "add",
      author: "John Traveller",
      timestamp: "2 min ago",
      description: "has commented on your video",
      unread: true,
    },
    {
      id: "2",
      type: "comment",
      author: "John Traveller",
      timestamp: "2 min ago",
      description: "has commented on your video",
      message: "Awesome video! A well-crafted UI truly enhances the overall user experience. Keep up the great work!",
      showActions: true,
      unread: true,
    },
    {
      id: "3",
      type: "file",
      author: "John Traveller",
      timestamp: "2 min ago",
      description: "Add File",
      file: { name: "File Name", size: "24MB" },
    },
  ]);

  return (
    <Activity
      items={items()}
      onDismiss={(item) => setItems((prev) => prev.filter((i) => i.id !== item.id))}
    />
  );
}

function CrashingWidget(props: { shouldThrow: boolean }) {
  return (
    <div class="rounded-md border border-border bg-bg-surface-2 p-3 text-xs text-text-secondary">
      {(() => {
        if (props.shouldThrow) {
          throw new Error("Simulated render exception in child subtree.");
        }
        return "Child subtree rendered cleanly.";
      })()}
    </div>
  );
}

export function ErrorBoundaryPreview() {
  const [boom, setBoom] = createSignal(false);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <Button variant="danger" size="sm" onClick={() => setBoom(true)}>
          Trigger Render Error
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setBoom(false)}>
          Reset State
        </Button>
      </div>
      <AppErrorBoundary>
        <CrashingWidget shouldThrow={boom()} />
      </AppErrorBoundary>
    </div>
  );
}

export function WithLoaderPreview() {
  const [loading, setLoading] = createSignal(false);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => setLoading((v) => !v)}>
          {loading() ? "Show Content" : "Show Loader"}
        </Button>
      </div>
      <div class="rounded-md border border-border bg-bg-base p-4">
        <WithLoader showLoader={loading()}>
          <p class="text-xs text-text-secondary">
            Loaded payload content rendered when <span class="font-mono text-text-primary">showLoader</span> is false.
          </p>
        </WithLoader>
      </div>
    </div>
  );
}

const CITATION_SOURCES = [
  {
    title: "Solid 2.0 Signals & Effects",
    url: "https://docs.solidjs.com/concepts/signals",
    description: "Updates batch per microtask; createEffect splits tracking from side effects.",
    quote: "Reads lag writes until the microtask or flush().",
  },
  {
    title: "Tailwind CSS v4 Theme Variables",
    url: "https://tailwindcss.com/docs/theme",
    description: "Design tokens defined in @theme map directly to CSS custom properties.",
    quote: "Every token stays reactive across light, dark, and custom presets.",
  },
  {
    title: "Motion for Web",
    url: "https://motion.dev/docs",
    description: "Hardware-accelerated spring and cubic-bezier micro-interactions.",
    quote: "Prefer transform and opacity for smooth 60fps UI transitions.",
  },
];

export function InlineCitationPreview() {
  return (
    <div class="rounded-lg border border-border bg-bg-surface-2 p-4 text-sm leading-relaxed text-text-secondary">
      <p>
        Modern reactive UIs{" "}
        <InlineCitation>
          <InlineCitationText>batch signal updates per microtask</InlineCitationText>
          <InlineCitationCard>
            <InlineCitationCardTrigger
              sources={CITATION_SOURCES.map((s) => s.url)}
            />
            <InlineCitationCardBody>
              <InlineCitationCarousel>
                <InlineCitationCarouselHeader>
                  <InlineCitationCarouselPrev />
                  <InlineCitationCarouselNext />
                  <InlineCitationCarouselIndex />
                </InlineCitationCarouselHeader>
                <InlineCitationCarouselContent>
                  <For each={CITATION_SOURCES}>
                    {(src) => (
                      <InlineCitationCarouselItem>
                        <InlineCitationSource
                          title={src.title}
                          url={src.url}
                          description={src.description}
                        />
                        <InlineCitationQuote>{src.quote}</InlineCitationQuote>
                      </InlineCitationCarouselItem>
                    )}
                  </For>
                </InlineCitationCarouselContent>
              </InlineCitationCarousel>
            </InlineCitationCardBody>
          </InlineCitationCard>
        </InlineCitation>{" "}
        and pair CSS custom-property tokens with{" "}
        <InlineCitation>
          <InlineCitationText>hardware-accelerated Motion primitives</InlineCitationText>
          <InlineCitationCard>
            <InlineCitationCardTrigger sources={["https://motion.dev/docs"]} />
            <InlineCitationCardBody>
              <div class="p-3.5">
                <InlineCitationSource
                  title="Motion for Web"
                  url="https://motion.dev/docs"
                  description="Spring & easing animations for interactive components."
                />
              </div>
            </InlineCitationCardBody>
          </InlineCitationCard>
        </InlineCitation>
        {" "}to deliver responsive, zero-jank interfaces across desktop and mobile viewports. By isolating state reads inside{" "}
        <InlineCitation>
          <InlineCitationText>fine-grained JSX expressions</InlineCitationText>
          <InlineCitationCard>
            <InlineCitationCardTrigger sources={["https://v2.solidjs.com/concepts/reactivity"]} />
            <InlineCitationCardBody>
              <div class="p-3.5 space-y-2">
                <InlineCitationSource
                  title="Solid 2.0 Reactivity"
                  url="https://v2.solidjs.com/concepts/reactivity"
                  description="Only the exact text nodes and attributes reading a signal update."
                />
                <InlineCitationQuote>
                  Components run once during setup; reactive expressions track dependencies directly at the DOM binding site.
                </InlineCitationQuote>
              </div>
            </InlineCitationCardBody>
          </InlineCitationCard>
        </InlineCitation>{" "}
        and avoiding layout-thrashing measurements during mount, applications maintain{" "}
        <InlineCitation>
          <InlineCitationText>sub-millisecond interaction latency</InlineCitationText>
          <InlineCitationCard>
            <InlineCitationCardTrigger
              sources={["https://web.dev/articles/inp", "https://developer.chrome.com/docs/lighthouse"]}
            />
            <InlineCitationCardBody>
              <div class="p-3.5 space-y-2">
                <InlineCitationSource
                  title="Interaction to Next Paint (INP)"
                  url="https://web.dev/articles/inp"
                  description="Core Web Vital measuring visual responsiveness after user input."
                />
                <InlineCitationQuote>
                  Good responsiveness means keeping main-thread input processing and layout recalculation well under 200ms.
                </InlineCitationQuote>
              </div>
            </InlineCitationCardBody>
          </InlineCitationCard>
        </InlineCitation>{" "}
        even when rendering thousands of rows or streaming live AI responses. Furthermore, pairing deterministic design tokens with{" "}
        <InlineCitation>
          <InlineCitationText>progressive offline caching</InlineCitationText>
          <InlineCitationCard>
            <InlineCitationCardTrigger
              sources={[
                "https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API",
                "https://developer.mozilla.org/en-US/docs/WebAssembly",
              ]}
            />
            <InlineCitationCardBody>
              <div class="p-3.5 space-y-2">
                <InlineCitationSource
                  title="Service Worker & PWA Caching"
                  url="https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API"
                  description="Network-first navigation and stale-while-revalidate static assets."
                />
                <InlineCitationQuote>
                  Pre-cached app shells, fonts, and Wasm binaries load reliably even on flaky or offline connections.
                </InlineCitationQuote>
              </div>
            </InlineCitationCardBody>
          </InlineCitationCard>
        </InlineCitation>{" "}
        ensures that typography, icons, and interactive controls remain consistent and immediately available across light and dark themes. Hover or click any citation pill above to inspect its underlying sources and excerpts.
      </p>
    </div>
  );
}

export function ProgressPreview() {
  const [value, setValue] = createSignal(64);
  const [variant, setVariant] = createSignal<ProgressVariant>("primary");
  const [size, setSize] = createSignal<ProgressSize>("md");
  const [striped, setStriped] = createSignal(false);
  const [indeterminate, setIndeterminate] = createSignal(false);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-1.5">
        <For each={["primary", "success", "warning", "danger", "info"] as ProgressVariant[]}>
          {(v) => (
            <Button
              variant={variant() === v ? "primary" : "secondary"}
              size="sm"
              onClick={() => setVariant(v)}
            >
              {v}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <For each={["xs", "sm", "md", "lg"] as ProgressSize[]}>
          {(s) => (
            <Button
              variant={size() === s ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSize(s)}
            >
              {s}
            </Button>
          )}
        </For>
        <Button
          variant={striped() ? "primary" : "secondary"}
          size="sm"
          onClick={() => setStriped((v) => !v)}
        >
          Striped
        </Button>
        <Button
          variant={indeterminate() ? "primary" : "secondary"}
          size="sm"
          onClick={() => setIndeterminate((v) => !v)}
        >
          Indeterminate
        </Button>
      </div>

      <div class="rounded-lg border border-border bg-bg-surface-2 p-4">
        <Progress
          label="Build pipeline"
          value={value()}
          variant={variant()}
          size={size()}
          striped={striped()}
          indeterminate={indeterminate()}
          showValue
        />
      </div>

      <div class="flex items-center gap-3">
        <input
          type="range"
          min="0"
          max="100"
          value={value()}
          disabled={indeterminate()}
          onInput={(e) => setValue(Number(e.currentTarget.value))}
          class="flex-1 accent-primary-500 cursor-pointer"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setValue((v) => (v >= 100 ? 0 : Math.min(100, v + 15)))}
        >
          +15%
        </Button>
      </div>
    </div>
  );
}

const DEMO_IMAGE_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2c2118"/><stop offset="55%" stop-color="#c26518"/><stop offset="100%" stop-color="#e89b42"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="620" cy="120" r="52" fill="#fcfaf5" fill-opacity="0.88"/><path d="M0 360 Q200 250 410 330 T800 290 L800 450 L0 450 Z" fill="#191613" fill-opacity="0.72"/><path d="M0 400 Q260 310 520 385 T800 350 L800 450 L0 450 Z" fill="#12100e" fill-opacity="0.9"/></svg>`
  );

export function ImagePreview() {
  const [aspectRatio, setAspectRatio] = createSignal<ImageAspectRatio>("16/9");
  const [fit, setFit] = createSignal<ImageFit>("cover");
  const [captionAlign, setCaptionAlign] = createSignal<ImageCaptionAlign>("left");
  const [zoomable, setZoomable] = createSignal(true);
  const [broken, setBroken] = createSignal(false);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <For each={["16/9", "4/3", "1/1", "21/9"] as ImageAspectRatio[]}>
          {(ratio) => (
            <Button
              variant={aspectRatio() === ratio ? "primary" : "secondary"}
              size="sm"
              onClick={() => setAspectRatio(ratio)}
            >
              {ratio}
            </Button>
          )}
        </For>
        <For each={["cover", "contain"] as ImageFit[]}>
          {(f) => (
            <Button
              variant={fit() === f ? "primary" : "secondary"}
              size="sm"
              onClick={() => setFit(f)}
            >
              fit: {f}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <For each={["left", "center", "right"] as ImageCaptionAlign[]}>
          {(align) => (
            <Button
              variant={captionAlign() === align ? "primary" : "secondary"}
              size="sm"
              onClick={() => setCaptionAlign(align)}
            >
              caption: {align}
            </Button>
          )}
        </For>
        <Button
          variant={zoomable() ? "primary" : "secondary"}
          size="sm"
          onClick={() => setZoomable((v) => !v)}
        >
          Zoomable: {zoomable() ? "On" : "Off"}
        </Button>
        <Button
          variant={broken() ? "danger" : "secondary"}
          size="sm"
          onClick={() => setBroken((v) => !v)}
        >
          {broken() ? "Restore Image" : "Simulate Error"}
        </Button>
      </div>

      <Image
        src={broken() ? "/non-existent-preview.png" : DEMO_IMAGE_SVG}
        alt="Warm sunset over geometric dunes"
        aspectRatio={aspectRatio()}
        fit={fit()}
        zoomable={zoomable()}
        captionAlign={captionAlign()}
        caption="Figure 1 — Warm espresso & amber horizon rendered with semantic <figure> and <figcaption>."
        overlay={
          <div class="flex justify-start">
            <span class="rounded bg-bg-surface/85 px-2 py-0.5 font-mono text-[10px] text-text-primary backdrop-blur-sm border border-border">
              {aspectRatio()} · {fit()}
            </span>
          </div>
        }
      />
    </div>
  );
}

interface VRow extends Record<string, unknown> {
  id: number;
  service: string;
  region: string;
  status: "healthy" | "degraded";
  latencyMs: number;
}

const VIRTUAL_ROWS: VRow[] = Array.from({ length: 10000 }, (_, i) => ({
  id: i + 1,
  service: `edge-node-${String(i + 1).padStart(5, "0")}`,
  region: ["us-east-1", "eu-central-1", "ap-south-1", "us-west-2"][i % 4],
  status: i % 17 === 0 ? "degraded" : "healthy",
  latencyMs: 12 + ((i * 19) % 140),
}));

const VIRTUAL_COLS: VirtualizedTableColumn<VRow>[] = [
  {
    key: "id",
    header: "#",
    width: "68px",
    sortable: true,
    cell: (r) => <span class="font-mono text-text-tertiary tabular-nums">{r.id}</span>,
  },
  {
    key: "service",
    header: "Service",
    width: "1.4fr",
    sortable: true,
    cell: (r) => <span class="font-mono font-medium text-text-primary">{r.service}</span>,
  },
  {
    key: "region",
    header: "Region",
    width: "1fr",
    sortable: true,
    cell: (r) => r.region,
  },
  {
    key: "status",
    header: "Status",
    width: "96px",
    sortable: true,
    cell: (r) => (
      <span
        class={
          r.status === "healthy"
            ? "inline-flex items-center gap-1 text-success-subtle-text"
            : "inline-flex items-center gap-1 text-warning-subtle-text"
        }
      >
        <span
          class={
            r.status === "healthy"
              ? "h-1.5 w-1.5 rounded-full bg-success-500"
              : "h-1.5 w-1.5 rounded-full bg-warning-500"
          }
        />
        {r.status}
      </span>
    ),
  },
  {
    key: "latencyMs",
    header: "Latency",
    width: "84px",
    align: "right",
    sortable: true,
    cell: (r) => <span class="font-mono tabular-nums">{r.latencyMs}ms</span>,
  },
];

export function VirtualizedTablePreview() {
  const [rowHeight, setRowHeight] = createSignal(38);
  const [selected, setSelected] = createSignal<(string | number)[]>([]);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <Button
            variant={rowHeight() === 34 ? "primary" : "secondary"}
            size="sm"
            onClick={() => setRowHeight(34)}
          >
            Compact (34px)
          </Button>
          <Button
            variant={rowHeight() === 44 ? "primary" : "secondary"}
            size="sm"
            onClick={() => setRowHeight(44)}
          >
            Comfortable (44px)
          </Button>
        </div>
        <span class="font-mono text-xs text-text-secondary tabular-nums">
          Selected: {selected().length}
        </span>
      </div>

      <VirtualizedTable
        data={VIRTUAL_ROWS}
        columns={VIRTUAL_COLS}
        rowHeight={rowHeight()}
        height={320}
        searchable
        selectable
        showStats
        selectedKeys={selected()}
        onSelectionChange={setSelected}
      />
    </div>
  );
}
