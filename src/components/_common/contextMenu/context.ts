import { createContext, useContext } from "solid-js";

export interface ContextMenuPoint {
  x: number;
  y: number;
}

export interface ContextMenuContextValue {
  isOpen: () => boolean;
  point: () => ContextMenuPoint;
  openAt: (x: number, y: number) => void;
  close: () => void;
  content: () => HTMLElement | undefined;
  setContent: (el: HTMLElement | undefined) => void;
}

export const ContextMenuContext = createContext<ContextMenuContextValue | null>(null);

export function useContextMenu(): ContextMenuContextValue {
  const ctx = useContext(ContextMenuContext);
  if (!ctx) {
    throw new Error("ContextMenu subcomponents must be used inside <ContextMenu>");
  }
  return ctx;
}

export interface ContextMenuRadioContextValue {
  value: () => string;
  onValueChange: (val: string) => void;
}

export const ContextMenuRadioContext = createContext<ContextMenuRadioContextValue | null>(null);

export interface ContextMenuSubContextValue {
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
  scheduleClose: () => void;
  cancelClose: () => void;
  trigger: () => HTMLElement | undefined;
  content: () => HTMLElement | undefined;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
}

export const ContextMenuSubContext = createContext<ContextMenuSubContextValue | null>(null);

export function useContextMenuSub(): ContextMenuSubContextValue {
  const ctx = useContext(ContextMenuSubContext);
  if (!ctx) {
    throw new Error("ContextMenuSubTrigger and ContextMenuSubContent must be used inside <ContextMenuSub>");
  }
  return ctx;
}
