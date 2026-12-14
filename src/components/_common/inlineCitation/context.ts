import { createContext, useContext } from "solid-js";

export interface InlineCitationCardContextValue {
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
  scheduleOpen: () => void;
  scheduleClose: () => void;
  cancelTimers: () => void;
  trigger: () => HTMLElement | undefined;
  content: () => HTMLElement | undefined;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
}

export const InlineCitationCardContext = createContext<InlineCitationCardContextValue | null>(null);

export function useInlineCitationCard(): InlineCitationCardContextValue {
  const ctx = useContext(InlineCitationCardContext);
  if (!ctx) {
    throw new Error("InlineCitationCardTrigger and InlineCitationCardBody must be used inside <InlineCitationCard>");
  }
  return ctx;
}

export interface InlineCitationCarouselContextValue {
  index: () => number;
  count: () => number;
  prev: () => void;
  next: () => void;
  setIndex: (idx: number) => void;
  registerItem: () => number;
}

export const InlineCitationCarouselContext =
  createContext<InlineCitationCarouselContextValue | null>(null);

export function useInlineCitationCarousel(): InlineCitationCarouselContextValue {
  const ctx = useContext(InlineCitationCarouselContext);
  if (!ctx) {
    throw new Error("InlineCitationCarousel subcomponents must be used inside <InlineCitationCarousel>");
  }
  return ctx;
}
