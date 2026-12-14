import { isServer } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

export type ThemeMode = "dark" | "light";
export type ThemePreset = "warm" | "slate" | "sage" | "rose" | "ocean" | "violet" | "ink";

export type ThemePresetMeta = {
  id: ThemePreset;
  label: string;
  swatchDark: string;
  swatchLight: string;
};

export const THEME_PRESETS: readonly ThemePresetMeta[] = [
  { id: "warm", label: "Warm", swatchDark: "#d97e24", swatchLight: "#c26518" },
  { id: "slate", label: "Slate", swatchDark: "#4c8dff", swatchLight: "#2d66d6" },
  { id: "sage", label: "Sage", swatchDark: "#3fa67c", swatchLight: "#257a56" },
  { id: "rose", label: "Rose", swatchDark: "#e06c75", swatchLight: "#c2414d" },
  { id: "ocean", label: "Ocean", swatchDark: "#35b2b8", swatchLight: "#167e85" },
  { id: "violet", label: "Violet", swatchDark: "#9b7bff", swatchLight: "#6b46d9" },
  { id: "ink", label: "Ink", swatchDark: "#d4d4d8", swatchLight: "#18181b" },
];

const STORAGE_KEY = "solidui-theme";
const PRESET_STORAGE_KEY = "solidui-theme-preset";

function isValidPreset(val: string | null): val is ThemePreset {
  return (
    val === "warm" ||
    val === "slate" ||
    val === "sage" ||
    val === "rose" ||
    val === "ocean" ||
    val === "violet" ||
    val === "ink"
  );
}

function getInitialTheme(): ThemeMode {
  if (isServer || typeof window === "undefined") return "dark";

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }

  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }

  return "dark";
}

function getInitialPreset(): ThemePreset {
  if (isServer || typeof window === "undefined") return "warm";
  try {
    const saved = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (isValidPreset(saved)) return saved;
  } catch {
    // Ignore storage access errors.
  }
  return "warm";
}

function applyThemeToDom(next: ThemeMode, nextPreset: ThemePreset) {
  if (isServer || typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", next);
  root.setAttribute("data-preset", nextPreset);
  root.classList.toggle("dark", next === "dark");
  root.classList.toggle("light", next === "light");
  root.style.colorScheme = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
    window.localStorage.setItem(PRESET_STORAGE_KEY, nextPreset);
  } catch {
    // Ignore storage errors.
  }
}

// Start with SSR-matching defaults so hydration never mismatches;
// `onSettled` below syncs the persisted localStorage/DOM theme immediately after mount.
const [theme, setThemeSignal] = createSignal<ThemeMode>("dark");
const [preset, setPresetSignal] = createSignal<ThemePreset>("warm");

let synced = false;

function syncThemeFromStorage() {
  if (isServer || typeof window === "undefined") return;
  const savedTheme = getInitialTheme();
  const savedPreset = getInitialPreset();
  setThemeSignal(savedTheme);
  setPresetSignal(savedPreset);
  applyThemeToDom(savedTheme, savedPreset);
}

export function useTheme() {
  onSettled(() => {
    if (isServer || typeof window === "undefined") return;
    if (!synced) {
      synced = true;
      syncThemeFromStorage();
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === PRESET_STORAGE_KEY) {
        syncThemeFromStorage();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  });

  const setTheme = (next: ThemeMode) => {
    applyThemeToDom(next, preset());
    setThemeSignal(next);
  };

  const toggleTheme = (): ThemeMode => {
    const next: ThemeMode = theme() === "dark" ? "light" : "dark";
    applyThemeToDom(next, preset());
    setThemeSignal(next);
    return next;
  };

  const setPreset = (nextPreset: ThemePreset): ThemePreset => {
    applyThemeToDom(theme(), nextPreset);
    setPresetSignal(nextPreset);
    return nextPreset;
  };

  const isDark = () => theme() === "dark";

  return {
    theme,
    preset,
    setTheme,
    toggleTheme,
    setPreset,
    isDark,
  };
}
