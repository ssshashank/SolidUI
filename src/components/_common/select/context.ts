import { Accessor, createContext, Setter, useContext } from "solid-js";
import type { OptionKeyValue } from "../../../types/option";

type SelectItemRecord = OptionKeyValue;

type SelectContextType = {
  isOpen: Accessor<boolean>;
  isMulti: Accessor<boolean>;
  values: Accessor<SelectItemRecord[]>;
  highlighted: Accessor<number>;
  items: Accessor<SelectItemRecord[]>;
  selectedColor: Accessor<string>;
  open: () => number;
  close: () => void;
  toggle: () => void;
  setValue: (value: SelectItemRecord) => void;
  toggleValue: (value: SelectItemRecord) => void;
  setHighlighted: Setter<number>;
  /** the item's element id, for aria-activedescendant */
  itemId: (index: number) => string;
  listId: string;
  onKeyDown: (e: KeyboardEvent) => void;
  registerItem: (item: SelectItemRecord) => number;
  trigger: Accessor<HTMLElement | undefined>;
  content: Accessor<HTMLElement | undefined>;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
};

const SelectContext = createContext<SelectContextType>();

const useSelect = () => {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error("Select component must be inside [Select]");
  return ctx;
};

export { useSelect, SelectContext };
export type { SelectContextType, SelectItemRecord };
