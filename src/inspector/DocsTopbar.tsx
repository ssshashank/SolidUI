import { useLocation } from "@solidjs/router";
import { createMemo, Show } from "solid-js";
import { ChevronRightIcon } from "../components/_icons/chevronRight";
import { FileIcon } from "../components/_icons/file";
import { GithubIcon } from "../components/_icons/github";
import { HomeIcon } from "../components/_icons/home";
import { motionPress } from "../utils/motion";
import { usePWA } from "../reactive/createPWA";
import { createOnlinePresence, createRealtimeConnection } from "../reactive/createRealtime";
import { COMPONENT_CATALOG, getComponentBySlug } from "./catalog";
import { ThemeControls } from "./ThemeControls";

export interface DocsTopbarProps {
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
}

function PanelExpandIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
    </svg>
  );
}

export function DocsTopbar(props: DocsTopbarProps) {
  const location = useLocation();
  const { canInstall, needRefresh, promptInstall, applyUpdate } = usePWA();
  // Wire VITE_REALTIME_WS_URL (see realtime-server/server.mjs) for a real,
  // cross-visitor online count; without it this falls back to a per-device
  // BroadcastChannel heartbeat (createOnlinePresence's own fallback).
  const presenceConnection = createRealtimeConnection({
    channelName: "solidui-presence",
    url: import.meta.env.VITE_REALTIME_WS_URL || undefined,
  });
  const { onlineCount } = createOnlinePresence("solidui-presence", presenceConnection);
  const isRealtimeRoute = () => location.pathname.startsWith("/realtime");

  const activeComponent = createMemo(() => {
    const match = location.pathname.match(/^\/components\/([^/]+)/);
    return match ? getComponentBySlug(match[1]) : undefined;
  });

  const formattedDate = createMemo(() =>
    new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date())
  );

  return (
    <header class="hidden md:sticky md:top-0 md:z-20 md:flex h-[52px] items-center justify-between gap-4 border-b border-border-subtle bg-bg-base/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      {/* Left: Optional Sidebar Expand + Breadcrumb */}
      <div class="flex min-w-0 items-center gap-2.5 text-xs">
        <Show when={props.sidebarCollapsed}>
          <button
            type="button"
            ref={motionPress()}
            onClick={() => props.onExpandSidebar()}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            class="mr-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-bg-surface text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary cursor-pointer"
          >
            <PanelExpandIcon />
          </button>
        </Show>

        <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5">
          <a
            href="/"
            aria-label="Overview"
            class="inline-flex items-center text-text-tertiary transition-colors hover:text-text-primary no-underline hover:no-underline"
          >
            <HomeIcon size={13} />
          </a>

          <ChevronRightIcon size={12} class="shrink-0 text-text-disabled" />

          <Show
            when={activeComponent()}
            fallback={
              <span class="truncate font-medium text-text-primary">Overview</span>
            }
          >
            {(doc) => (
              <>
                <span class="hidden truncate text-text-tertiary sm:inline">
                  {doc().category}
                </span>
                <ChevronRightIcon
                  size={12}
                  class="hidden shrink-0 text-text-disabled sm:inline"
                />
                <span class="truncate font-medium text-text-primary">
                  {doc().name}
                </span>
              </>
            )}
          </Show>
        </nav>
      </div>

      {/* Right: Metadata Pill + Theme Toggle */}
      <div class="flex shrink-0 items-center gap-2">
        <Show
          when={activeComponent()}
          fallback={
            <span class="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-text-secondary">
              <span>{formattedDate()}</span>
              <span class="text-text-disabled">·</span>
              <span class="font-mono text-[11px] text-text-tertiary">
                {COMPONENT_CATALOG.length} items
              </span>
            </span>
          }
        >
          {(doc) => (
            <span class="inline-flex max-w-[320px] items-center gap-1.5 px-2 py-1 font-mono text-[11px] text-text-secondary">
              <FileIcon size={12} class="shrink-0 text-text-tertiary" />
              <span class="truncate">{doc().sourcePath}</span>
            </span>
          )}
        </Show>

        <Show when={isRealtimeRoute()}>
          <span
            title="Active realtime tabs connected"
            class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-300"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{onlineCount()} online</span>
          </span>
        </Show>

        <Show when={needRefresh()}>
          <button
            type="button"
            ref={motionPress()}
            onClick={() => applyUpdate()}
            aria-label="Update app"
            title="New version available — click to update"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-primary-subtle-border bg-primary-subtle-bg px-2.5 text-xs font-medium text-primary-600 dark:text-primary-300 transition-colors hover:bg-primary-500/15 cursor-pointer"
          >
            Update
          </button>
        </Show>

        <Show when={canInstall()}>
          <button
            type="button"
            ref={motionPress()}
            onClick={() => void promptInstall()}
            aria-label="Install app"
            title="Install solidUI app"
            class="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-bg-surface px-2.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary cursor-pointer"
          >
            Install
          </button>
        </Show>

        <ThemeControls />

        <a
          href="https://github.com/ssshashank/SolidUI"
          target="_blank"
          rel="noopener noreferrer"
          ref={motionPress()}
          aria-label="GitHub repository"
          title="View on GitHub"
          class="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-[background-color,color] duration-[150ms] ease-[var(--ease-out)] hover:bg-bg-surface-2 hover:text-text-primary"
        >
          <GithubIcon size={15} />
        </a>
      </div>
    </header>
  );
}
