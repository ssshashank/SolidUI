import { createMemo, For, Show } from "solid-js";
import { Popover, PopoverContent, PopoverTrigger } from "../components/_common/popover";
import { THEME_PRESETS, useTheme, type ThemePreset } from "../reactive/createTheme";
import { motionPress } from "../utils/motion";
import { notifyThemeChange, notifyThemePresetChange } from "./sooner";

function SunIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function ChevronDownSmall() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/**
 * Standalone light/dark mode toggle button.
 */
export function ThemeModeToggle() {
  const { isDark, toggleTheme } = useTheme();

  const handleToggleMode = () => {
    notifyThemeChange(toggleTheme());
  };

  return (
    <button
      type="button"
      ref={motionPress()}
      onClick={handleToggleMode}
      aria-label={isDark() ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark() ? "Switch to light mode" : "Switch to dark mode"}
      class="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-[background-color,color] duration-[150ms] ease-[var(--ease-out)] hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
    >
      <Show when={isDark()} fallback={<MoonIcon />}>
        <SunIcon />
      </Show>
    </button>
  );
}

/**
 * Shared header color-theme popover selector and light/dark mode toggle.
 */
export function ThemeControls() {
  const { theme, preset, isDark, setPreset } = useTheme();

  const activeMeta = createMemo(
    () => THEME_PRESETS.find((item) => item.id === preset()) ?? THEME_PRESETS[0]
  );

  const handleSelectPreset = (next: ThemePreset) => {
    if (preset() === next) return;
    setPreset(next);
    notifyThemePresetChange(next, theme());
  };

  return (
    <div class="flex items-center gap-1.5">
      <Popover>
        <PopoverTrigger
          aria-label="Choose color theme"
          title="Choose color theme"
          style="h-8 w-auto gap-1.5 rounded-md px-2 text-xs font-medium text-text-secondary transition-[background-color,color] duration-[150ms] ease-[var(--ease-out)] hover:bg-bg-surface-2 hover:text-text-primary"
        >
          <span
            class="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15 dark:border-white/20"
            style={{
              "background-color": isDark()
                ? activeMeta().swatchDark
                : activeMeta().swatchLight,
            }}
          />
          <span class="hidden sm:inline text-text-primary">{activeMeta().label}</span>
          <ChevronDownSmall />
        </PopoverTrigger>

        <PopoverContent
          placement="bottom-end"
          style="w-60 rounded-lg border border-border-strong bg-bg-surface p-2.5 text-xs text-text-primary"
        >
          <div class="mb-2 flex items-center justify-between px-1">
            <span class="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              Color Theme
            </span>
            <span class="font-mono text-[10px] text-text-tertiary">
              {isDark() ? "Dark" : "Light"}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-1.5">
            <For each={THEME_PRESETS}>
              {(item) => {
                const active = () => preset() === item.id;
                return (
                  <button
                    type="button"
                    ref={motionPress()}
                    onClick={() => handleSelectPreset(item.id)}
                    aria-label={`${item.label} theme`}
                    aria-pressed={active() ? "true" : "false"}
                    class={[
                      "flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] cursor-pointer",
                      active()
                        ? "border-primary-subtle-border bg-primary-subtle-bg font-medium text-text-primary"
                        : "border-border-subtle bg-bg-surface-2/50 text-text-secondary hover:border-border hover:bg-bg-surface-2 hover:text-text-primary",
                    ]}
                  >
                    <span class="flex items-center gap-2 min-w-0">
                      <span
                        class="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15 dark:border-white/20"
                        style={{
                          "background-color": isDark() ? item.swatchDark : item.swatchLight,
                        }}
                      />
                      <span class="truncate">{item.label}</span>
                    </span>
                    <Show when={active()}>
                      <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
                    </Show>
                  </button>
                );
              }}
            </For>
          </div>
        </PopoverContent>
      </Popover>

      <ThemeModeToggle />
    </div>
  );
}
