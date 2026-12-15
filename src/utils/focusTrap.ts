import { Accessor, createEffect, untrack } from "solid-js";
import { isServer } from "@solidjs/web";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusable(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null
  );
}

/**
 * Traps Tab/Shift+Tab inside `getPanel()` while `isActive()` is true, moves focus into
 * the panel on activation, and restores focus to `getReturnFocusTo()` (or whatever had
 * focus beforehand) on deactivation — the keyboard/screen-reader behavior WCAG 2.4.3 and
 * the ARIA Dialog pattern require from Modal/Drawer overlays.
 */
export function createFocusTrap(
  getPanel: Accessor<HTMLElement | undefined>,
  isActive: Accessor<boolean>,
  getReturnFocusTo?: Accessor<HTMLElement | undefined>
): void {
  createEffect(
    () => [isActive(), getPanel()] as const,
    ([active, panel]) => {
      if (!active || !panel || isServer || typeof document === "undefined") return;

      const previouslyFocused = (document.activeElement as HTMLElement | null) ?? undefined;

      if (!panel.contains(document.activeElement)) {
        const [first] = getFocusable(panel);
        if (first) {
          first.focus({ preventScroll: true });
        } else {
          panel.setAttribute("tabindex", "-1");
          panel.focus({ preventScroll: true });
        }
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Tab") return;
        const items = getFocusable(panel);
        if (items.length === 0) {
          e.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      };

      panel.addEventListener("keydown", onKeyDown);

      return () => {
        panel.removeEventListener("keydown", onKeyDown);
        const returnTo = untrack(() => getReturnFocusTo?.()) ?? previouslyFocused;
        returnTo?.focus?.({ preventScroll: true });
      };
    }
  );
}
