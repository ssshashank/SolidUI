import { createContext, useContext } from "solid-js";

export type ResizableDirection = "horizontal" | "vertical";

export interface ResizablePanelMeta {
  id: string;
  defaultSize?: number;
  minSize: () => number;
  maxSize: () => number;
  collapsible: () => boolean;
  collapsedSize: () => number;
  onCollapse?: () => void;
  onExpand?: () => void;
  onResize?: (size: number) => void;
}

export interface ResizableContextValue {
  direction: () => ResizableDirection;
  registerPanel: (meta: ResizablePanelMeta) => number;
  unregisterPanel: (id: string) => void;
  registerHandle: (id: string) => number;
  unregisterHandle: (id: string) => void;
  getPanelSize: (id: string, fallback?: number) => number;
  startDrag: (handleIndex: number, clientX: number, clientY: number) => void;
  nudgeHandle: (handleIndex: number, deltaPct: number) => void;
  resetHandle: (handleIndex: number) => void;
  activeHandleIndex: () => number | null;
}

export const ResizableContext = createContext<ResizableContextValue | null>(null);

export function useResizable(): ResizableContextValue {
  const ctx = useContext(ResizableContext);
  if (!ctx) {
    throw new Error("ResizablePanel and ResizableHandle must be used inside <ResizablePanelGroup>");
  }
  return ctx;
}
