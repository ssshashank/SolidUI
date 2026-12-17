import { useLocation } from "@solidjs/router";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { GithubIcon } from "../components/_icons/github";
import { HomeIcon } from "../components/_icons/home";
import { LayersIcon } from "../components/_icons/layers";
import { SolidUILogo } from "../components/_icons/solidUILogo";
import { motionNavItem, motionPress } from "../utils/motion";
import { COMPONENT_CATALOG, INSPECTOR_CATEGORIES } from "./catalog";
import { SKILLS_CATALOG } from "./skills";
import { ThemeControls } from "./ThemeControls";

export interface DocsSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

function PanelCollapseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
    </svg>
  );
}

export function DocsSidebar(props: DocsSidebarProps) {
  const location = useLocation();
  const [query, setQuery] = createSignal("");
  const [mobileOpen, setMobileOpen] = createSignal(false);
  const [drawerMounted, setDrawerMounted] = createSignal(false);
  const [drawerVisible, setDrawerVisible] = createSignal(false);

  let desktopSearchRef: HTMLInputElement | undefined;
  let mobileSearchRef: HTMLInputElement | undefined;

  onSettled(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      const isModK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const isSlash = !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "/";

      if (!isModK && !isSlash) return;
      e.preventDefault();

      const isMobile = window.innerWidth < 768;
      if (isMobile) {
        setMobileOpen(true);
        requestAnimationFrame(() => {
          mobileSearchRef?.focus();
          mobileSearchRef?.select();
        });
      } else {
        if (props.collapsed) {
          props.onToggleCollapse?.();
        }
        requestAnimationFrame(() => {
          desktopSearchRef?.focus();
          desktopSearchRef?.select();
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  createEffect(
    () => mobileOpen(),
    (open) => {
      if (open) {
        setDrawerMounted(true);
        const frame = requestAnimationFrame(() => setDrawerVisible(true));
        return () => cancelAnimationFrame(frame);
      }
      setDrawerVisible(false);
      const timer = setTimeout(() => setDrawerMounted(false), 300);
      return () => clearTimeout(timer);
    }
  );

  const grouped = createMemo(() => {
    const q = query().trim().toLowerCase();
    return INSPECTOR_CATEGORIES.map((category) => {
      const items = COMPONENT_CATALOG.filter((item) => {
        if (item.category !== category) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q)
        );
      });
      return { category, items };
    }).filter((group) => group.items.length > 0);
  });

  const isOverviewActive = () => location.pathname === "/overview";
  const isMotionActive = () => location.pathname === "/motion";
  const isPerformanceActive = () => location.pathname === "/performance";
  const isMcpActive = () => location.pathname === "/mcp";
  const isGuidesActive = () => location.pathname.startsWith("/guides");
  const isGraphsActive = () => location.pathname === "/graphs";
  const isRealtimeActive = () => location.pathname === "/realtime";
  const isCanvasActive = () => location.pathname === "/canvas";
  const isJsonUiActive = () => location.pathname === "/json-ui";
  const isLunaActive = () => location.pathname === "/luna" || location.pathname.startsWith("/luna/");
  const isWebGpuActive = () => location.pathname === "/webgpu";
  const isSkillsActive = () => location.pathname.startsWith("/skills");
  const isLandingActive = () => location.pathname === "/";
  const isItemActive = (slug: string) => location.pathname === `/components/${slug}`;

  const sidebarContent = (isMobile = false) => (
    <div class="flex h-full flex-col">
      {/* Brand Header (aligned to 52px Topbar) */}
      <div class="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-border-subtle px-3.5">
        <a
          ref={motionNavItem()}
          href="/"
          onClick={() => setMobileOpen(false)}
          class="flex min-w-0 flex-1 items-center gap-2.5 text-text-primary no-underline hover:no-underline"
        >
          <SolidUILogo size={28} class="shrink-0" />
          <span class="truncate text-sm font-semibold leading-tight text-text-primary">
            solidUI
          </span>
        </a>
        <Show
          when={!isMobile && props.onToggleCollapse}
          fallback={
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              class="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
            >
              ✕
            </button>
          }
        >
          <button
            type="button"
            ref={motionPress()}
            onClick={() => props.onToggleCollapse?.()}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
          >
            <PanelCollapseIcon />
          </button>
        </Show>
      </div>

      {/* Search */}
      <div class="border-b border-border-subtle px-3 py-2.5">
        <div class="relative flex items-center">
          <input
            ref={(el) => {
              if (isMobile) mobileSearchRef = el;
              else desktopSearchRef = el;
            }}
            type="search"
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (query()) {
                  setQuery("");
                } else {
                  e.currentTarget.blur();
                }
              }
            }}
            placeholder="Search components..."
            aria-label="Search components (⌘K)"
            class="w-full rounded-md border border-border bg-bg-surface py-1.5 pr-11 pl-2.5 text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-primary-500"
          />
          <Show
            when={query().length > 0}
            fallback={
              <kbd
                aria-hidden="true"
                class="pointer-events-none absolute right-2 rounded border border-border bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] leading-none text-text-tertiary"
              >
                ⌘K
              </kbd>
            }
          >
            <button
              type="button"
              ref={motionPress()}
              onClick={() => {
                setQuery("");
                if (isMobile) mobileSearchRef?.focus();
                else desktopSearchRef?.focus();
              }}
              aria-label="Clear search"
              title="Clear search"
              class="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded border border-border-subtle bg-bg-surface-2 text-text-tertiary transition-colors hover:border-border-strong hover:text-text-primary cursor-pointer"
            >
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </Show>
        </div>
      </div>

      {/* Nav List */}
      <nav
        aria-label="Component navigation"
        class={["flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 py-3", !isMobile && "md:pb-14"]}
      >
        <a
          ref={motionNavItem()}
          href="/"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isLandingActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M3 9h18" />
            </svg>
            <span>Home</span>
          </span>
          <span class="rounded-full border border-border-subtle bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-text-tertiary">
            UI
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/overview"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isOverviewActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <HomeIcon size={14} />
            <span>Overview</span>
          </span>
          <span class="font-mono text-[10px] text-text-tertiary">{COMPONENT_CATALOG.length}</span>
        </a>

        <a
          ref={motionNavItem()}
          href="/motion"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isMotionActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
            <span>Motion Playground</span>
          </span>
          <span class="rounded-full border border-warning-subtle-border bg-warning-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-warning-subtle-text">Lab</span>
        </a>

        <a
          ref={motionNavItem()}
          href="/performance"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isPerformanceActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 20V10" />
              <path d="M18 20V4" />
              <path d="M6 20v-4" />
            </svg>
            <span>Performance &amp; Vitals</span>
          </span>
          <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-success-subtle-text">
            99
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/mcp"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isMcpActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 2v4" />
              <path d="M12 18v4" />
              <path d="m4.93 4.93 2.83 2.83" />
              <path d="m16.24 16.24 2.83 2.83" />
              <path d="M2 12h4" />
              <path d="M18 12h4" />
              <path d="m4.93 19.07 2.83-2.83" />
              <path d="m16.24 7.76 2.83-2.83" />
            </svg>
            <span>MCP Configurator</span>
          </span>
          <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary-600 dark:text-primary-300">
            MCP
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/guides"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isGuidesActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
            </svg>
            <span>Content Guides</span>
          </span>
          <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-info-subtle-text">
            SSG
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/graphs"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isGraphsActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
            <span>Graphs &amp; Charts</span>
          </span>
          <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-success-subtle-text">
            13
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/realtime"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isRealtimeActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" />
              <path d="M1.42 9a16 16 0 0 1 21.16 0" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <circle cx="12" cy="20" r="1" />
            </svg>
            <span>Solid Realtime</span>
          </span>
          <span class="rounded-full border border-warning-subtle-border bg-warning-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-warning-subtle-text">
            WS
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/canvas"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isCanvasActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <path d="M10 6.5h4a2 2 0 0 1 2 2V14" />
            </svg>
            <span>Canvas Studio</span>
          </span>
          <span class="rounded-full border border-success-subtle-border bg-success-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-success-subtle-text">
            Board
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/json-ui"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isJsonUiActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1" />
              <path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" />
            </svg>
            <span>JSON → UI</span>
          </span>
          <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-info-subtle-text">
            Tree
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/luna"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-3 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isLunaActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
            <span>Luna</span>
          </span>
          <span class="rounded-full border border-info-subtle-border bg-info-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-info-subtle-text">
            Kit
          </span>
        </a>

        <a
          ref={motionNavItem()}
          href="/webgpu"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-4 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isWebGpuActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8" />
              <path d="M12 17v4" />
            </svg>
            <span>WebGPU</span>
          </span>
          <span class="rounded-full border border-pending-subtle-border bg-pending-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-pending-subtle-text">
            GPU
          </span>
        </a>

        {/* Agent Skills Link (opens /skills card page) */}
        <a
          ref={motionNavItem()}
          href="/skills"
          onClick={() => setMobileOpen(false)}
          class={[
            "mb-4 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium no-underline transition-colors duration-[150ms] hover:no-underline",
            isSkillsActive()
              ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
              : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
          ]}
        >
          <span class="flex items-center gap-2.5">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 2L2 7l10 5 10-5-10-5Z" />
              <path d="m2 17 10 5 10-5" />
              <path d="m2 12 10 5 10-5" />
            </svg>
            <span>Skills &amp; Guides</span>
          </span>
          <span class="rounded-full border border-primary-subtle-border bg-primary-subtle-bg px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary-600 dark:text-primary-300">
            {SKILLS_CATALOG.length}
          </span>
        </a>

        <Show
          when={grouped().length > 0}
          fallback={
            <p class="px-2.5 py-4 text-xs text-text-tertiary">
              No components match "{query()}".
            </p>
          }
        >
          <div class="space-y-4">
            <For each={grouped()}>
              {(group) => (
                <div>
                  <div class="mb-1.5 flex items-center justify-between border-b border-border-subtle px-2.5 pb-1">
                    <span class="text-[10px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                      {group.category}
                    </span>
                    <span class="rounded bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                      {group.items.length}
                    </span>
                  </div>
                  <ul class="space-y-0.5">
                    <For each={group.items}>
                      {(item) => (
                        <li>
                          <a
                            ref={motionNavItem()}
                            href={`/components/${item.slug}`}
                            onClick={() => setMobileOpen(false)}
                            class={[
                              "flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs no-underline transition-[background-color,color,border-color] duration-[150ms] ease-[var(--ease-out)] hover:no-underline",
                              isItemActive(item.slug)
                                ? "bg-primary-subtle-bg font-medium text-primary-600 dark:text-primary-300 border border-primary-subtle-border"
                                : "text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary border border-transparent",
                            ]}
                          >
                            <span class="truncate">{item.name}</span>
                          </a>
                        </li>
                      )}
                    </For>
                  </ul>
                </div>
              )}
            </For>
          </div>
        </Show>
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div class="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-border-subtle bg-bg-base/95 px-4 backdrop-blur md:hidden">
        <a href="/" class="flex items-center gap-2 text-sm font-semibold text-text-primary no-underline hover:no-underline">
          <LayersIcon size={16} class="text-primary-500 dark:text-primary-400" />
          <span>solidUI</span>
        </a>
        <div class="flex items-center gap-2">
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
          <button
            type="button"
            ref={motionPress()}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen() ? "Close sidebar" : "Open sidebar"}
            title={mobileOpen() ? "Close sidebar" : "Open sidebar"}
            class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-text-primary transition-[background-color] duration-[160ms] ease-[var(--ease-out)] cursor-pointer"
          >
            <PanelCollapseIcon />
            <span>{mobileOpen() ? "Close" : "Sidebar"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <Show when={drawerMounted()}>
        <div
          data-animated
          class={[
            "fixed inset-0 z-40 bg-black/55 transition-opacity duration-[250ms] ease-[var(--ease-out)] md:hidden",
            drawerVisible() ? "opacity-100" : "opacity-0",
          ]}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          data-animated
          class={[
            "fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-sidebar-bg transition-transform duration-[300ms] ease-[var(--ease-drawer)] md:hidden",
            drawerVisible() ? "translate-x-0" : "-translate-x-full",
          ]}
        >
          {sidebarContent(true)}
        </aside>
      </Show>

      {/* Desktop Sticky Sidebar */}
      <Show when={!props.collapsed}>
        <aside class="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col border-r border-border-subtle bg-sidebar-bg">
          {sidebarContent(false)}
        </aside>
      </Show>
    </>
  );
}
