import { Accessor, createContext, useContext } from "solid-js";

type DropdownContextType = {
  isOpen: Accessor<boolean>;
  toggle: () => void;
  open: () => void;
  close: () => void;
  trigger: Accessor<HTMLElement | undefined>;
  content: Accessor<HTMLElement | undefined>;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
};

// null when there is no Dropdown above: useDropdown throws, a DropdownItem on its own still works
const DropdownContext = createContext<DropdownContextType | null>(null);

const useDropdown = () => {
  const ctx = useContext(DropdownContext);
  if (!ctx) throw new Error("Dropdown component must be inside [Dropdown]");

  return ctx;
};

export { useDropdown, DropdownContext };
export type { DropdownContextType };
