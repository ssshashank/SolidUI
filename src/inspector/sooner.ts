import { createSooner } from "../components/_common/sooner";
import { THEME_PRESETS, type ThemeMode, type ThemePreset } from "../reactive/createTheme";

const appSooner = createSooner("bottom-right");

export const AppSoonerHost = appSooner.SoonerComponent;
export const notifySooner = appSooner.triggerSooner;

export function notifyThemeChange(next: ThemeMode) {
  notifySooner(`Switched to ${next === "light" ? "Light" : "Dark"} mode`, "info", 1800);
}

export function notifyThemePresetChange(nextPreset: ThemePreset, mode: ThemeMode) {
  const label = THEME_PRESETS.find((p) => p.id === nextPreset)?.label ?? nextPreset;
  notifySooner(`${label} theme (${mode === "light" ? "Light" : "Dark"})`, "info", 1800);
}
