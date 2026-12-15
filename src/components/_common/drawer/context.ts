import { createContext, useContext } from "solid-js";

export type DrawerSide = "left" | "right" | "top" | "bottom";
export type DrawerSize = "sm" | "md" | "lg" | "xl" | "full";

export interface DrawerContextValue {
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  side: () => DrawerSide;
  size: () => DrawerSize;
  trigger: () => HTMLElement | undefined;
  content: () => HTMLElement | undefined;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
  titleId: () => string | undefined;
  setTitleId: (id: string | undefined) => void;
}

export const DrawerContext = createContext<DrawerContextValue | null>(null);

export function useDrawer(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error("Drawer subcomponents must be used within <Drawer>");
  }
  return ctx;
}
