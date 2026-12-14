import { onSettled } from "solid-js";

export interface CreateKeyComboOptions {
  ignoreInputs?: boolean;
  preventDefault?: boolean;
}

/**
 * Binds a declarative keyboard shortcut (e.g. `"mod+k"`, `"shift+/"`, `"escape"`) on `window`.
 */
export function createKeyCombo(
  combo: string,
  handler: (event: KeyboardEvent) => void,
  options: CreateKeyComboOptions = {}
): void {
  const parts = combo
    .toLowerCase()
    .split("+")
    .map((p) => p.trim())
    .filter(Boolean);

  const wantMod = parts.includes("mod");
  const wantShift = parts.includes("shift");
  const wantAlt = parts.includes("alt");
  const keyTarget = parts.find((p) => p !== "mod" && p !== "shift" && p !== "alt") ?? "";

  onSettled(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (options.ignoreInputs ?? true) {
        const target = e.target as HTMLElement | null;
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target?.isContentEditable
        ) {
          return;
        }
      }

      const hasMod = e.metaKey || e.ctrlKey;
      if (wantMod !== hasMod) return;
      if (wantShift !== e.shiftKey) return;
      if (wantAlt !== e.altKey) return;
      if (e.key.toLowerCase() !== keyTarget) return;

      if (options.preventDefault ?? true) {
        e.preventDefault();
      }
      handler(e);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
