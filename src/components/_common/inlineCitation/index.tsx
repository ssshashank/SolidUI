import {
  createEffect,
  createSignal,
  onCleanup,
  onSettled,
  Show,
  type ParentComponent,
} from "solid-js";
import { isServer, Portal, type JSX } from "@solidjs/web";
import { createFloatingPopper, type Placement } from "../../../reactive/createFloatingPopper";
import { _CN } from "../../../utils/cn";
import { attachMotionPress } from "../../../utils/motion";
import {
  InlineCitationCardContext,
  InlineCitationCarouselContext,
  useInlineCitationCard,
  useInlineCitationCarousel,
} from "./context";

export { useInlineCitationCard, useInlineCitationCarousel } from "./context";

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export interface InlineCitationProps {
  children?: JSX.Element;
  class?: string;
}

export function InlineCitation(props: InlineCitationProps) {
  return (
    <span class={_CN("group inline items-center gap-1", props.class)}>
      {props.children}
    </span>
  );
}

export interface InlineCitationTextProps {
  children?: JSX.Element;
  class?: string;
}

export function InlineCitationText(props: InlineCitationTextProps) {
  return (
    <span
      class={_CN(
        "rounded-xs transition-colors duration-[150ms] ease-[var(--ease-out)] group-hover:bg-primary-subtle-bg/60",
        props.class
      )}
    >
      {props.children}
    </span>
  );
}

export interface InlineCitationCardProps {
  openDelay?: number;
  closeDelay?: number;
  children?: JSX.Element;
}

export const InlineCitationCard: ParentComponent<InlineCitationCardProps> = (props) => {
  const [isOpen, setIsOpen] = createSignal(false);
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>();
  const [content, setContent] = createSignal<HTMLElement | undefined>();

  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const cancelTimers = () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
  };

  const open = () => {
    cancelTimers();
    setIsOpen(true);
  };

  const close = () => {
    cancelTimers();
    setIsOpen(false);
  };

  const scheduleOpen = () => {
    cancelTimers();
    const delay = props.openDelay ?? 60;
    openTimer = setTimeout(() => setIsOpen(true), delay);
  };

  const scheduleClose = () => {
    cancelTimers();
    const delay = props.closeDelay ?? 140;
    closeTimer = setTimeout(() => setIsOpen(false), delay);
  };

  onCleanup(() => {
    cancelTimers();
  });

  return (
    <InlineCitationCardContext
      value={{
        isOpen,
        open,
        close,
        scheduleOpen,
        scheduleClose,
        cancelTimers,
        trigger,
        content,
        setTrigger,
        setContent,
      }}
    >
      {props.children}
    </InlineCitationCardContext>
  );
};

export interface InlineCitationCardTriggerProps {
  sources?: string[];
  children?: JSX.Element;
  class?: string;
}

export function InlineCitationCardTrigger(props: InlineCitationCardTriggerProps) {
  const ctx = useInlineCitationCard();
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (!btnRef) return;
    ctx.setTrigger(btnRef);
    return attachMotionPress(btnRef);
  });

  const label = () => {
    const list = props.sources ?? [];
    if (list.length === 0) return "source";
    const host = extractHostname(list[0]);
    return list.length > 1 ? `${host} +${list.length - 1}` : host;
  };

  return (
    <button
      ref={btnRef}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.isOpen() ? "true" : "false"}
      onMouseEnter={ctx.scheduleOpen}
      onMouseLeave={ctx.scheduleClose}
      onFocus={ctx.open}
      onBlur={ctx.scheduleClose}
      onClick={() => (ctx.isOpen() ? ctx.close() : ctx.open())}
      class={_CN(
        "mx-1 inline-flex h-5 items-center gap-1 rounded-full border border-border bg-bg-surface-2 px-2 py-0 text-[11px] font-medium text-text-secondary align-baseline transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] hover:border-primary-subtle-border hover:bg-primary-subtle-bg hover:text-primary-600 dark:hover:text-primary-300 cursor-pointer",
        props.class
      )}
    >
      <Show when={!props.children} fallback={props.children}>
        <span>{label()}</span>
      </Show>
    </button>
  );
}

export interface InlineCitationCardBodyProps {
  placement?: Placement;
  class?: string;
  children?: JSX.Element;
}

export function InlineCitationCardBody(props: InlineCitationCardBodyProps) {
  const ctx = useInlineCitationCard();
  const [mounted, setMounted] = createSignal(false);
  const [visible, setVisible] = createSignal(false);

  createEffect(
    () => ctx.isOpen(),
    (opened) => {
      if (opened) {
        setMounted(true);
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
      }
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
        ctx.setContent(undefined);
      }, 170);
      return () => clearTimeout(timer);
    }
  );

  createEffect(
    () => [ctx.isOpen(), ctx.trigger(), ctx.content()] as const,
    ([opened, triggerEl, contentEl]) => {
      if (!opened || !triggerEl || !contentEl) return;
      return createFloatingPopper(
        () => triggerEl,
        () => contentEl,
        props.placement ?? "bottom-start",
        8
      );
    }
  );

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div
          role="dialog"
          data-animated
          ref={(el) => ctx.setContent(el)}
          onMouseEnter={ctx.cancelTimers}
          onMouseLeave={ctx.scheduleClose}
          class={_CN(
            "z-[100] w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-border-strong bg-bg-surface text-text-primary transition-[opacity,transform] duration-[170ms] ease-[var(--ease-out)] origin-top-left",
            visible() ? "opacity-100 translate-y-0 scale-100" : "opacity-0 -translate-y-1 scale-[0.96] pointer-events-none",
            props.class
          )}
        >
          {props.children}
        </div>
      </Portal>
    </Show>
  );
}

/* ==========================================================================
   Carousel subcomponents for multi-source citations
   ========================================================================== */

export function InlineCitationCarousel(props: { children?: JSX.Element; class?: string }) {
  const [index, setIndex] = createSignal(0);
  const [count, setCount] = createSignal(0);
  let nextIdx = 0;

  const registerItem = () => {
    const assigned = nextIdx++;
    setCount(nextIdx);
    return assigned;
  };

  const prev = () => {
    const total = count();
    if (total <= 1) return;
    setIndex((i) => (i - 1 + total) % total);
  };

  const next = () => {
    const total = count();
    if (total <= 1) return;
    setIndex((i) => (i + 1) % total);
  };

  return (
    <InlineCitationCarouselContext value={{ index, count, prev, next, setIndex, registerItem }}>
      <div class={_CN("flex flex-col", props.class)}>{props.children}</div>
    </InlineCitationCarouselContext>
  );
}

export function InlineCitationCarouselHeader(props: { children?: JSX.Element; class?: string }) {
  return (
    <div
      class={_CN(
        "flex items-center justify-between gap-2 border-b border-border-subtle bg-bg-surface-2 px-3 py-2",
        props.class
      )}
    >
      {props.children}
    </div>
  );
}

export function InlineCitationCarouselPrev(props: { class?: string }) {
  const carousel = useInlineCitationCarousel();
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef);
  });

  return (
    <button
      ref={btnRef}
      type="button"
      aria-label="Previous citation"
      onClick={carousel.prev}
      class={_CN(
        "inline-flex h-6 w-6 items-center justify-center rounded border border-border bg-bg-surface text-text-secondary hover:text-text-primary cursor-pointer",
        props.class
      )}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
    </button>
  );
}

export function InlineCitationCarouselNext(props: { class?: string }) {
  const carousel = useInlineCitationCarousel();
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef);
  });

  return (
    <button
      ref={btnRef}
      type="button"
      aria-label="Next citation"
      onClick={carousel.next}
      class={_CN(
        "inline-flex h-6 w-6 items-center justify-center rounded border border-border bg-bg-surface text-text-secondary hover:text-text-primary cursor-pointer",
        props.class
      )}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

export function InlineCitationCarouselIndex(props: { class?: string }) {
  const carousel = useInlineCitationCarousel();
  return (
    <span class={_CN("ml-auto font-mono text-[11px] tabular-nums text-text-tertiary", props.class)}>
      {carousel.count() > 0 ? `${carousel.index() + 1} / ${carousel.count()}` : "0 / 0"}
    </span>
  );
}

export function InlineCitationCarouselContent(props: { children?: JSX.Element; class?: string }) {
  return <div class={_CN("p-3.5", props.class)}>{props.children}</div>;
}

export function InlineCitationCarouselItem(props: { children?: JSX.Element; class?: string }) {
  const carousel = useInlineCitationCarousel();
  const [itemIndex, setItemIndex] = createSignal(0);

  onSettled(() => {
    setItemIndex(carousel.registerItem());
  });

  return (
    <Show when={carousel.index() === itemIndex()}>
      <div class={_CN("space-y-2", props.class)}>{props.children}</div>
    </Show>
  );
}

export interface InlineCitationSourceProps {
  title?: string;
  url?: string;
  description?: string;
  class?: string;
  children?: JSX.Element;
}

export function InlineCitationSource(props: InlineCitationSourceProps) {
  return (
    <div class={_CN("space-y-1", props.class)}>
      <Show when={props.title}>
        <h4 class="text-xs font-semibold leading-snug text-text-primary">{props.title}</h4>
      </Show>
      <Show when={props.url}>
        <a
          href={props.url}
          target="_blank"
          rel="noreferrer"
          class="inline-flex max-w-full items-center gap-1 truncate font-mono text-[11px] text-text-link hover:underline"
        >
          <span class="truncate">{props.url}</span>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>
      </Show>
      <Show when={props.description}>
        <p class="text-xs leading-relaxed text-text-secondary line-clamp-3">{props.description}</p>
      </Show>
      {props.children}
    </div>
  );
}

export function InlineCitationQuote(props: { children?: JSX.Element; class?: string }) {
  return (
    <blockquote
      class={_CN(
        "border-l-2 border-primary-subtle-border pl-2.5 text-xs italic text-text-secondary",
        props.class
      )}
    >
      {props.children}
    </blockquote>
  );
}

export default InlineCitation;
