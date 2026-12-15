import { createSignal } from "solid-js";
import { Button } from "../../components/_common/button";
import { EventCard } from "../../components/_common/card";
import { notifySooner } from "../sooner";
import Container from "../../components/_common/container";
import { Footer } from "../../components/_common/footer";
import { GithubIcon } from "../../components/_icons/github";
import { SolidUILogo } from "../../components/_icons/solidUILogo";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "../../components/_common/resizable";
import { Sidebar, type SidebarNavItem } from "../../components/_common/sidebar";
import {
  SidebarActionButton,
  SidebarEmptyState,
  SidebarListItem,
  SidebarPanelHeader,
} from "../../components/_common/sidebarPanel";
import { Slot } from "../../components/_common/slot";
import { Text } from "../../components/_common/text";
import { ContainerIcon } from "../../components/_icons/container";
import { LayersIcon } from "../../components/_icons/layers";
import { NetworkIcons } from "../../components/_icons/network";
import { PlayIcon } from "../../components/_icons/play";
import { StopIcon } from "../../components/_icons/stop";
import { VolumeIcon } from "../../components/_icons/volume";

export function CardPreview() {
  const [published, setPublished] = createSignal(false);

  return (
    <div class="flex flex-col gap-4 w-full">
      <EventCard
        date="April 27"
        time="5:00 PM"
        title="Poolside Party"
        location="Los Angeles, CA"
        amount="$5,790.00"
        trendLabel="Today"
        trendValue="6.5%"
        trendDirection="up"
        attendees={[
          { name: "Olivia", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop" },
          { name: "Alex", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop" },
          { name: "Maya", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop" },
        ]}
        extraAttendeesLabel="+45 more"
        attendeeSuffix="are down"
        onEdit={() => notifySooner("Opening Poolside Party editor...", "info", 1800)}
        onCopyLink={() => notifySooner("Poolside Party invite link copied.", "success", 1800)}
      />

      <EventCard
        date="June 4"
        time="7:00 PM"
        title="Rave"
        location="Miami, FL"
        amount="$0.00"
        trendLabel="Today"
        trendValue="0.0%"
        trendDirection="flat"
        statusLabel={published() ? "Published" : "Draft"}
        showPublish={!published()}
        onEdit={() => notifySooner("Opening Rave editor...", "info", 1800)}
        onCopyLink={() => notifySooner("Rave invite link copied.", "success", 1800)}
        onPublish={() => {
          setPublished(true);
          notifySooner("Rave is now live!", "success", 2200);
        }}
      />
    </div>
  );
}

export function ContainerPreview() {
  return (
    <div class="flex flex-col gap-3">
      <Container class="rounded-lg border border-border bg-bg-surface-2 p-4">
        <p class="text-sm font-medium text-text-primary">Default div Container</p>
        <p class="mt-1 text-xs text-text-secondary">
          Merges both `style` and `class` props with `_CN`.
        </p>
      </Container>

      <Container
        as="article"
        style="rounded-lg border border-primary-subtle-border bg-primary-subtle-bg p-4"
      >
        <p class="text-sm font-medium text-primary-700 dark:text-primary-300">Polymorphic &lt;article&gt; Container</p>
        <p class="mt-1 text-xs text-text-secondary">
          Rendered with `as="article"` and styled via `style` prop.
        </p>
      </Container>
    </div>
  );
}

export function SidebarPreview() {
  const [activeRoute, setActiveRoute] = createSignal("/containers");
  const [selectedItem, setSelectedItem] = createSignal("api-gateway");

  const navItems: SidebarNavItem[] = [
    {
      id: "containers",
      label: "Containers",
      icon: <ContainerIcon size={18} />,
      navigateTo: "/containers",
      component: (p) => (
        <div class="p-3 space-y-2">
          <SidebarPanelHeader title={p.label} badge={2} subtitle="running" />
          <ul class="space-y-1">
            <SidebarListItem
              isActive={selectedItem() === "api-gateway"}
              icon={<ContainerIcon size={14} />}
              title="api-gateway"
              subtitle="nginx:alpine"
              onClick={() => setSelectedItem("api-gateway")}
            />
            <SidebarListItem
              isActive={selectedItem() === "worker-pool"}
              icon={<ContainerIcon size={14} />}
              title="worker-pool"
              subtitle="node:22-slim"
              onClick={() => setSelectedItem("worker-pool")}
            />
          </ul>
        </div>
      ),
    },
    {
      id: "images",
      label: "Images",
      icon: <LayersIcon size={18} />,
      navigateTo: "/images",
      component: (p) => (
        <div class="p-3 space-y-2">
          <SidebarPanelHeader title={p.label} badge={2} subtitle="local cache" />
          <ul class="space-y-1">
            <SidebarListItem
              isActive={selectedItem() === "postgres:16"}
              icon={<LayersIcon size={14} />}
              title="postgres:16"
              subtitle="412 MB"
              onClick={() => setSelectedItem("postgres:16")}
            />
            <SidebarListItem
              isActive={selectedItem() === "redis:7"}
              icon={<LayersIcon size={14} />}
              title="redis:7-alpine"
              subtitle="38 MB"
              onClick={() => setSelectedItem("redis:7")}
            />
          </ul>
        </div>
      ),
    },
    {
      id: "volumes",
      label: "Volumes",
      icon: <VolumeIcon size={18} />,
      navigateTo: "/volumes",
      component: (p) => (
        <div class="p-3 space-y-2">
          <SidebarPanelHeader title={p.label} badge={1} subtitle="persistent" />
          <ul class="space-y-1">
            <SidebarListItem
              isActive={selectedItem() === "pg-data"}
              icon={<VolumeIcon size={14} />}
              title="pg-data"
              subtitle="12.4 GB"
              onClick={() => setSelectedItem("pg-data")}
            />
          </ul>
        </div>
      ),
    },
    {
      id: "networks",
      label: "Networks",
      icon: <NetworkIcons size={18} />,
      navigateTo: "/networks",
      component: (p) => (
        <div class="p-3 space-y-2">
          <SidebarPanelHeader title={p.label} badge={1} subtitle="bridge" />
          <ul class="space-y-1">
            <SidebarListItem
              isActive={selectedItem() === "app-mesh"}
              icon={<NetworkIcons size={14} />}
              title="app-mesh"
              subtitle="172.18.0.0/16"
              onClick={() => setSelectedItem("app-mesh")}
            />
          </ul>
        </div>
      ),
    },
  ];

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <span>Click rail icons or list items — stays inside preview</span>
        <span class="rounded border border-border bg-bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-text-primary">
          {activeRoute()}
        </span>
      </div>

      <div class="flex h-[320px] overflow-hidden rounded-lg border border-border bg-bg-base">
        <Sidebar
          class="md:w-[270px] h-full md:h-full border-r border-border-subtle"
          _navItems={navItems}
          isActiveRoutes={(route) => activeRoute() === route}
          onNavigate={(route) => setActiveRoute(route === "/" ? "/containers" : route)}
        />
        <div class="flex min-w-0 flex-1 flex-col justify-between gap-4 bg-bg-surface/60 p-5">
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div class="flex items-center gap-2">
                <span class="h-2 w-2 rounded-full bg-emerald-500 shadow-xs" />
                <span class="text-xs font-semibold text-text-primary">Cluster Inspector</span>
              </div>
              <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Online
              </span>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="rounded-xl border border-border-subtle bg-bg-surface p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                  Active Route
                </p>
                <div class="mt-1.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {activeRoute()}
                  </span>
                </div>
              </div>

              <div class="rounded-xl border border-border-subtle bg-bg-surface p-3">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                  Selected Resource
                </p>
                <div class="mt-1.5 flex items-center gap-1.5">
                  <span class="inline-flex items-center rounded-md border border-primary-subtle-border bg-primary-subtle-bg px-2 py-0.5 font-mono text-xs font-medium text-primary-600 dark:text-primary-300">
                    {selectedItem()}
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Healthy
              </span>
              <span class="inline-flex items-center rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-600 dark:text-sky-400">
                us-east-1
              </span>
              <span class="inline-flex items-center rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                overlay2
              </span>
              <span class="inline-flex items-center rounded-full border border-border bg-bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                TLS 1.3
              </span>
            </div>
          </div>

          <div class="rounded-xl border border-border-subtle bg-bg-surface px-3.5 py-2.5 text-[11px] text-text-secondary">
            Uses <span class="font-mono font-medium text-primary-600 dark:text-primary-300">onNavigate</span> so clicking rail icons switches panels locally without leaving the page.
          </div>
        </div>
      </div>
    </div>
  );
}

export function SidebarPanelPreview() {
  const [activeId, setActiveId] = createSignal("api");
  const [showEmpty, setShowEmpty] = createSignal(false);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => setShowEmpty((v) => !v)}>
          {showEmpty() ? "Show List" : "Show Empty State"}
        </Button>
      </div>

      <div class="rounded-lg border border-border bg-bg-base p-3">
        <SidebarPanelHeader
          title="Workloads"
          subtitle="docker.local"
          badge={showEmpty() ? 0 : 2}
        />

        {showEmpty() ? (
          <div class="py-6">
            <SidebarEmptyState message="No running workloads found." />
          </div>
        ) : (
          <ul class="mt-2">
            <SidebarListItem
              isActive={activeId() === "api"}
              onClick={() => setActiveId("api")}
              icon={<ContainerIcon size={16} />}
              color="var(--color-success)"
              title="api-server"
              subtitle="node:22-alpine · 3000"
              actions={
                <SidebarActionButton variant="danger" title="Stop">
                  <StopIcon size={13} />
                </SidebarActionButton>
              }
            />
            <SidebarListItem
              isLast
              dimmed
              isActive={activeId() === "worker"}
              onClick={() => setActiveId("worker")}
              icon={<ContainerIcon size={16} />}
              color="var(--color-text-tertiary)"
              title="queue-worker"
              subtitle="redis:7-alpine · exited"
              actions={
                <SidebarActionButton variant="success" title="Start">
                  <PlayIcon size={13} />
                </SidebarActionButton>
              }
            />
          </ul>
        )}
      </div>
    </div>
  );
}

export function SlotPreview() {
  const [clicks, setClicks] = createSignal(0);

  return (
    <div class="flex flex-col gap-3">
      <p class="text-xs text-text-secondary">
        Slot forwards classes and handlers directly onto its child element using Solid 2 merge.
      </p>
      <div class="flex items-center gap-3">
        <Slot
          class="rounded-md border border-primary-subtle-border bg-primary-subtle-bg px-3 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-300 cursor-pointer"
          onClick={() => setClicks((c) => c + 1)}
        >
          <button type="button">Merged Slot Button ({clicks()})</button>
        </Slot>
      </div>
    </div>
  );
}

export function TextPreview() {
  return (
    <div class="flex flex-col gap-3 rounded-lg border border-border-subtle bg-bg-base p-4">
      <div class="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-2">
        <Text as="h1" style="text-2xl font-bold tracking-tight text-text-primary">
          Display Heading (h1)
        </Text>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">as="h1"</span>
      </div>
      <div class="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-2">
        <Text as="h2" style="text-xl font-semibold tracking-tight text-text-primary">
          Section Heading (h2)
        </Text>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">as="h2"</span>
      </div>
      <div class="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-2">
        <Text as="h3" style="text-base font-semibold text-text-primary">
          Subsection Heading (h3)
        </Text>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">as="h3"</span>
      </div>
      <div class="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-2">
        <Text as="h4" style="text-sm font-semibold text-text-primary">
          Card Title (h4)
        </Text>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">as="h4"</span>
      </div>
      <div class="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-2">
        <Text style="text-xs leading-relaxed text-text-secondary">
          Default paragraph rendered cleanly with theme text tokens and polymorphic element support.
        </Text>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">default p</span>
      </div>
      <div class="flex items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <Text as="span" style="text-xs text-text-tertiary">
            Inline muted caption
          </Text>
          <Text as="code" style="w-fit rounded border border-border bg-code-bg px-2 py-0.5 font-mono text-xs text-code-text">
            Text as="code"
          </Text>
        </div>
        <span class="shrink-0 font-mono text-[10px] text-text-tertiary">span / code</span>
      </div>
    </div>
  );
}

export function ResizablePreview() {
  const [withHandle, setWithHandle] = createSignal(true);
  const [sizes, setSizes] = createSignal<number[]>([35, 65]);

  return (
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={() => setWithHandle((v) => !v)}>
          withHandle: {withHandle() ? "On" : "Off"}
        </Button>
        <span class="font-mono text-xs text-text-secondary">
          {Math.round(sizes()[0] ?? 35)}% / {Math.round(sizes()[1] ?? 65)}%
        </span>
      </div>

      <ResizablePanelGroup
        direction="horizontal"
        onLayout={setSizes}
        class="h-[220px] rounded-lg border border-border bg-bg-surface"
      >
        <ResizablePanel defaultSize={35} minSize={20} maxSize={65}>
          <div class="flex h-full items-center justify-center bg-bg-surface-2/60 p-4 text-center">
            <div>
              <p class="text-xs font-semibold text-text-primary">One</p>
              <p class="mt-0.5 text-[11px] text-text-tertiary">Drag or use Arrow keys</p>
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle={withHandle()} />

        <ResizablePanel defaultSize={65} minSize={30}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={40} minSize={25}>
              <div class="flex h-full items-center justify-center p-4">
                <span class="text-xs font-semibold text-text-primary">Two (Top)</span>
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle={withHandle()} />
            <ResizablePanel defaultSize={60} minSize={25}>
              <div class="flex h-full items-center justify-center bg-bg-surface-2/40 p-4">
                <span class="text-xs font-semibold text-text-primary">Three (Bottom)</span>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

export function FooterPreview() {
  return (
    <Footer
      brand={
        <>
          <SolidUILogo size={22} />
          <span>solidUI</span>
        </>
      }
      tagline="Fine-grained Solid 2.0 components, Motion micro-interactions, WebAssembly, and AI Elements."
      statusLabel="All systems operational"
      columns={[
        {
          title: "Components",
          links: [
            { label: "Inputs & Controls", href: "/components/button" },
            { label: "AI Elements", href: "/components/ai-message" },
            { label: "WebAssembly", href: "/components/wasm" },
          ],
        },
        {
          title: "Resources",
          links: [
            { label: "Content Guides", href: "/guides" },
            { label: "Motion Playground", href: "/motion" },
            { label: "Speed Lab", href: "/performance" },
          ],
        },
        {
          title: "Ecosystem",
          links: [
            { label: "MCP Configurator", href: "/mcp" },
            { label: "Agent Skills", href: "/skills" },
            { label: "GitHub", href: "https://github.com/ssshashank/SolidUI", external: true },
          ],
        },
      ]}
      bottomLeft="© 2026 solidUI · MIT License"
      bottomRight={
        <a
          href="https://github.com/ssshashank/SolidUI"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          class="inline-flex items-center gap-1.5 text-text-secondary no-underline hover:text-text-primary hover:no-underline"
        >
          <GithubIcon size={14} />
          <span>GitHub</span>
        </a>
      }
    />
  );
}
