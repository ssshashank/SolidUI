import { onSettled, ParentComponent, useContext } from "solid-js";
import { _CN } from "../../../utils/cn";
import { attachMotionAccordion } from "../../../utils/motion";
import { JSX } from "@solidjs/web/jsx-runtime";
import { firstHtml } from "../../../utils/firstHtml";
import { ChevronDownIcon } from "../../_icons/chevronDown";
import { AccordionContext } from "./context";

type AccordionType = {
  children?: JSX.Element;
  class?: string;
  group?: string;
};

export const Accordion: ParentComponent<AccordionType> = (props) => {
  return (
    <AccordionContext value={{ group: props.group }}>
      <div class={_CN("space-y-2", props.class)}>
        {props.children}
      </div>
    </AccordionContext>
  );
};

type AccordionItemType = {
  title: JSX.Element;
  children: JSX.Element;
  open?: boolean;
};

export function AccordionItem(props: AccordionItemType) {
  const ctx = useContext(AccordionContext);
  let detailsEl: HTMLDetailsElement | undefined;
  let summaryEl: HTMLElement | undefined;
  let contentEl: HTMLDivElement | undefined;
  let chevronEl: SVGSVGElement | undefined;

  onSettled(() => {
    if (!detailsEl || !summaryEl || !contentEl || !chevronEl) return;
    return attachMotionAccordion(detailsEl, summaryEl, contentEl, chevronEl);
  });

  return (
    <details
      ref={(el) => (detailsEl = el)}
      name={ctx?.group}
      class="group overflow-hidden rounded-md border border-border bg-bg-surface text-text-primary transition-[border-color,background-color] duration-[160ms] ease-[var(--ease-out)] open:border-border-strong"
      open={props.open}
    >
      <summary
        ref={(el) => (summaryEl = el)}
        class="flex items-center justify-between gap-2 cursor-pointer px-3 py-2.5 text-[13px] font-medium select-none list-none hover:bg-bg-surface-2/70 transition-colors duration-[150ms]"
      >
        <span>{props.title}</span>
        <ChevronDownIcon
          ref={(el) => (chevronEl = el)}
          size={14}
          style={firstHtml() && props.open ? { transform: "rotate(180deg)" } : undefined}
          class="shrink-0 text-text-tertiary transition-colors group-open:text-text-primary"
        />
      </summary>
      <div ref={(el) => (contentEl = el)} class="overflow-hidden">
        <div class="border-t border-border-subtle px-3 pb-3 pt-2 text-xs leading-relaxed text-text-secondary">
          {props.children}
        </div>
      </div>
    </details>
  );
}
