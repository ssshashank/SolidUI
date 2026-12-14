import { createSignal, onSettled, type Accessor } from "solid-js";

export interface CreateLocalStorageResult<T> {
  value: Accessor<T>;
  setValue: (next: T | ((prev: T) => T)) => void;
  remove: () => void;
}

/**
 * Hydration-safe reactive `localStorage` signal with cross-tab `storage` event sync.
 */
export function createLocalStorage<T>(
  key: string,
  initialValue: T
): CreateLocalStorageResult<T> {
  const [value, setInternal] = createSignal<T>(initialValue as Exclude<T, Function>);

  onSettled(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        setInternal(() => JSON.parse(raw) as T);
      }
    } catch {
      // Ignore malformed JSON or restricted storage
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      if (e.newValue === null) {
        setInternal(() => initialValue);
        return;
      }
      try {
        setInternal(() => JSON.parse(e.newValue!) as T);
      } catch {
        // Ignore parse errors from external writes
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  });

  const setValue = (next: T | ((prev: T) => T)) => {
    const resolved =
      typeof next === "function" ? (next as (prev: T) => T)(value()) : next;
    setInternal(() => resolved);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch {
        // Ignore quota/storage errors
      }
    }
  };

  const remove = () => {
    setInternal(() => initialValue);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    }
  };

  return { value, setValue, remove };
}
