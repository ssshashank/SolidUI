import { createSignal, onSettled } from "solid-js";

/**
 * True once the element given to `ref` is near the viewport, and it stays true after that.
 * Heavy blocks (a wasm app, a highlighted code block) below the fold then cost nothing until you scroll to them:
 *
 *   const [ref, near] = createNear();
 *   <div ref={ref} style={near() ? undefined : { "min-height": "7rem" }}><Show when={near()}>...</Show></div>
 *
 * The min-height keeps the page length steady while the block is not there yet. Without IntersectionObserver
 * (old browsers) it turns true right after mount; on the server it stays false. A hook, not a wrapper component, so that the
 * children stay plain JSX of the page and keep reacting to its signals.
 */
export function createNear(margin = "500px 0px") {
  // false on the server too: a server render must not decide for the client, hydration would keep it
  const [near, setNear] = createSignal(false);
  let el: HTMLElement | undefined;
  onSettled(() => {
    if (near() || !el) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  });
  return [(node: HTMLElement) => void (el = node), near] as const;
}
