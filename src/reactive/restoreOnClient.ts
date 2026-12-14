import { isHydrating, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";

/**
 * Runs client-only state restoration after hydration settles (or immediately on client nav),
 * never on the server.
 */
export function restoreOnClient(restore: () => unknown): void {
  const hydrating = !isServer && isHydrating();
  if (!isServer && !hydrating) void restore();
  onSettled(() => {
    if (hydrating) void restore();
  });
}
