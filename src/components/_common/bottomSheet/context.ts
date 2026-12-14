import { createContext, useContext } from "solid-js";

type BottomSheetContextType = {
  isOpen: () => boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
  trigger?: () => HTMLElement | undefined;
  content?: () => HTMLElement | undefined;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
};

const BottomSheetContext = createContext<BottomSheetContextType>();

const useBottomSheet = () => {
  const ctx = useContext(BottomSheetContext);
  if (!ctx) throw new Error("Bottom sheet component must be inside [BottomSheet.Root]");
  return ctx;
};

export { useBottomSheet, BottomSheetContext };
export type { BottomSheetContextType };
