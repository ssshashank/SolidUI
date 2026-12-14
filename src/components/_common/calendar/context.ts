import { Accessor, createContext, useContext } from "solid-js";

export type CalendarContextType = {
  isOpen: () => boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
  trigger: Accessor<HTMLElement | undefined>;
  content: Accessor<HTMLElement | undefined>;
  setTrigger: (el: HTMLElement | undefined) => void;
  setContent: (el: HTMLElement | undefined) => void;
  value: Accessor<Date | null>;
  setValue: (d: Date) => void;
  viewMonth: Accessor<Date>;
  setViewMonth: (d: Date) => void;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  minDate: Accessor<Date | undefined>;
  maxDate: Accessor<Date | undefined>;
  placeholder: Accessor<string>;
};

const CalendarContext = createContext<CalendarContextType>();

const useCalendar = () => {
  const ctx = useContext(CalendarContext);
  if (!ctx) throw new Error("Calendar component must be used inside Calendar.Root");
  return ctx;
};

export { CalendarContext, useCalendar };
