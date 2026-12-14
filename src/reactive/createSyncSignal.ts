import { createSignal, type Accessor, type SignalOptions } from "solid-js";

/**
 * Signal whose reads return the latest write synchronously within the same turn
 * while still notifying Solid 2 subscribers cleanly.
 */
export function createSyncSignal<T>(
  initial: T,
  options?: SignalOptions<T>
): [get: Accessor<T>, set: (next: T | ((prev: T) => T)) => T] {
  let current = initial;
  const [read, write] = createSignal<T>(initial as Exclude<T, Function>, options);

  const get: Accessor<T> = () => {
    read();
    return current;
  };

  const set = (next: T | ((prev: T) => T)) => {
    current = typeof next === "function" ? (next as (prev: T) => T)(current) : next;
    const committed = current;
    write(() => committed as Exclude<T, Function>);
    return committed;
  };

  return [get, set];
}
