/**
 * WAI-ARIA Menu pattern keyboard contract (the same one Radix's Menu
 * primitive follows): ArrowDown/ArrowUp move focus between `[role="menuitem"]`
 * descendants of `panel`, Home/End jump to the first/last. Focuses the first
 * item immediately if nothing inside `panel` already has focus (covers
 * keyboard-triggered opens). Returns a cleanup function.
 */
export function attachMenuArrowNav(panel: HTMLElement): () => void {
  const getItems = () =>
    Array.from(
      panel.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')
    );

  if (!panel.contains(document.activeElement)) {
    getItems()[0]?.focus();
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const items = getItems();
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  panel.addEventListener("keydown", onKeyDown);
  return () => panel.removeEventListener("keydown", onKeyDown);
}
