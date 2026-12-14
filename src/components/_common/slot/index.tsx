import { children, createEffect, createMemo, omit, ParentProps } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";

export interface SlotProps extends ParentProps {
  class?: string;
  style?: JSX.CSSProperties | string;
  onClick?: JSX.EventHandlerUnion<HTMLElement, MouseEvent>;
  ref?: (el: HTMLElement) => void;
  [key: string]: unknown;
}

const RESERVED_KEYS = new Set(["children", "class", "style", "onClick", "ref"]);

function toElements(value: unknown): HTMLElement[] {
  if (typeof HTMLElement === "undefined") return [];
  const items = Array.isArray(value) ? value : [value];
  const elements: HTMLElement[] = [];
  for (const item of items) {
    if (Array.isArray(item)) {
      elements.push(...toElements(item));
    } else if (item instanceof HTMLElement) {
      elements.push(item);
    }
  }
  return elements;
}

/**
 * Polymorphic slot primitive that forwards classes, styles, attributes, refs,
 * and click handlers directly onto its child DOM elements.
 */
const Slot = (props: SlotProps) => {
  const resolved = children(() => props.children);
  const rest = omit(props, "children", "class", "style", "onClick", "ref");
  const baseClassMap = new WeakMap<HTMLElement, string>();

  const targetElements = createMemo(() => {
    if (isServer) return [];
    return toElements(resolved.toArray());
  });

  createEffect(
    () => [targetElements(), props.class] as const,
    ([elements, slotClass]) => {
      for (const el of elements) {
        if (!baseClassMap.has(el)) {
          baseClassMap.set(el, el.getAttribute("class") ?? "");
        }
        const merged = _CN(baseClassMap.get(el), slotClass);
        if (merged) {
          el.setAttribute("class", merged);
        } else {
          el.removeAttribute("class");
        }
      }
    }
  );

  createEffect(
    () => [targetElements(), props.style] as const,
    ([elements, slotStyle]) => {
      if (!slotStyle) return;
      for (const el of elements) {
        if (typeof slotStyle === "string") {
          const prev = el.getAttribute("style") ?? "";
          el.setAttribute("style", prev ? `${prev};${slotStyle}` : slotStyle);
        } else {
          Object.assign(el.style, slotStyle);
        }
      }
    }
  );

  createEffect(
    () => [targetElements(), props.onClick] as const,
    ([elements, onClick]) => {
      if (!onClick) return;
      const listener = (event: MouseEvent) => {
        if (typeof onClick === "function") {
          (onClick as (e: MouseEvent) => void)(event);
        }
      };
      for (const el of elements) {
        el.addEventListener("click", listener);
      }
      return () => {
        for (const el of elements) {
          el.removeEventListener("click", listener);
        }
      };
    }
  );

  createEffect(
    () => [targetElements(), props.ref] as const,
    ([elements, refCb]) => {
      if (typeof refCb === "function" && elements[0]) {
        refCb(elements[0]);
      }
    }
  );

  createEffect(
    () => [targetElements(), Object.entries(rest)] as const,
    ([elements, entries]) => {
      for (const el of elements) {
        for (const [key, value] of entries) {
          if (RESERVED_KEYS.has(key)) continue;
          if (value === undefined || value === null || value === false) {
            el.removeAttribute(key);
          } else if (value === true) {
            el.setAttribute(key, "");
          } else if (typeof value !== "function") {
            el.setAttribute(key, String(value));
          }
        }
      }
    }
  );

  return <>{resolved()}</>;
};

Slot.Root = Slot;

export { Slot };
