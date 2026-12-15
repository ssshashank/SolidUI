import {
  createEffect,
  createSignal,
  omit,
  onCleanup,
  onSettled,
  Show,
  useContext,
  type ParentComponent,
} from "solid-js";
import { isServer, Portal, type JSX } from "@solidjs/web";
import { createFloatingPopper } from "../../../reactive/createFloatingPopper";
import type { PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMenuArrowNav } from "../../../utils/menuKeyboardNav";
import { attachMotionPress } from "../../../utils/motion";
import {
  ContextMenuContext,
  ContextMenuRadioContext,
  ContextMenuSubContext,
  useContextMenu,
  useContextMenuSub,
  type ContextMenuPoint,
} from "./context";

export { useContextMenu, useContextMenuSub } from "./context";

export interface ContextMenuProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: JSX.Element;
}

export const ContextMenu: ParentComponent<ContextMenuProps> = (props) => {
  const [internalOpen, setInternalOpen] = createSignal(false);
  const [point, setPoint] = createSignal<ContextMenuPoint>({ x: 0, y: 0 });
  const [content, setContent] = createSignal<HTMLElement | undefined>();

  const isOpen = () => (props.open !== undefined ? props.open : internalOpen());

  const setOpen = (next: boolean) => {
    if (props.open === undefined) setInternalOpen(next);
    props.onOpenChange?.(next);
  };

  const openAt = (x: number, y: number) => {
    setPoint({ x, y });
    setOpen(true);
  };

  const close = () => setOpen(false);

  // Close on Escape and outside pointerdown / scroll
  createEffect(
    () => isOpen(),
    (opened) => {
      if (!opened || isServer || typeof document === "undefined") return;

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!target) return;
        const menuEl = content();
        if (menuEl && menuEl.contains(target)) return;
        // Also ignore clicks inside any portaled submenu
        if (target instanceof Element && target.closest('[data-context-submenu="true"]')) return;
        close();
      };

      document.addEventListener("keydown", onKeyDown);
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        document.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }
  );

  return (
    <ContextMenuContext value={{ isOpen, point, openAt, close, content, setContent }}>
      {props.children}
    </ContextMenuContext>
  );
};

export interface ContextMenuTriggerProps extends PrimitiveDivProps {
  disabled?: boolean;
  children?: JSX.Element;
  style?: string;
}

export function ContextMenuTrigger(props: ContextMenuTriggerProps) {
  const rest = omit(props, "disabled", "children", "class", "style", "onContextMenu", "onPointerDown", "onPointerUp", "onPointerCancel");
  const ctx = useContextMenu();
  let longPressTimer: ReturnType<typeof setTimeout> | undefined;

  onCleanup(() => {
    clearTimeout(longPressTimer);
  });

  return (
    <div
      onContextMenu={(e) => {
        if (props.disabled) return;
        e.preventDefault();
        ctx.openAt(e.clientX, e.clientY);
        if (typeof props.onContextMenu === "function") {
          (props.onContextMenu as (ev: MouseEvent) => void)(e);
        }
      }}
      onPointerDown={(e) => {
        if (props.disabled || e.pointerType !== "touch") return;
        const x = e.clientX;
        const y = e.clientY;
        clearTimeout(longPressTimer);
        longPressTimer = setTimeout(() => ctx.openAt(x, y), 500);
      }}
      onPointerUp={() => clearTimeout(longPressTimer)}
      onPointerCancel={() => clearTimeout(longPressTimer)}
      class={_CN("select-none", props.class, props.style)}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export interface ContextMenuContentProps {
  children?: JSX.Element;
  class?: string;
  style?: string;
}

export function ContextMenuContent(props: ContextMenuContentProps) {
  const ctx = useContextMenu();
  const [mounted, setMounted] = createSignal(false);
  const [visible, setVisible] = createSignal(false);
  const [coords, setCoords] = createSignal<ContextMenuPoint>({ x: 0, y: 0 });
  const [panelEl, setPanelEl] = createSignal<HTMLDivElement>();
  let menuRef: HTMLDivElement | undefined;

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

  // Clamp coordinates within viewport bounds
  createEffect(
    () => [mounted(), ctx.isOpen(), ctx.point()] as const,
    ([isMounted, opened, pt]) => {
      if (!isMounted || !opened || isServer || typeof window === "undefined") return;
      const updatePos = () => {
        if (!menuRef) {
          setCoords(pt);
          return;
        }
        const rect = menuRef.getBoundingClientRect();
        const pad = 8;
        const maxX = Math.max(pad, window.innerWidth - rect.width - pad);
        const maxY = Math.max(pad, window.innerHeight - rect.height - pad);
        setCoords({
          x: Math.min(Math.max(pad, pt.x), maxX),
          y: Math.min(Math.max(pad, pt.y), maxY),
        });
      };
      updatePos();
      const frame = requestAnimationFrame(updatePos);
      return () => cancelAnimationFrame(frame);
    }
  );

  // WAI-ARIA Menu pattern keyboard contract (same one Radix's Menu follows).
  createEffect(
    () => [mounted(), ctx.isOpen(), panelEl()] as const,
    ([isMounted, opened, panel]) => {
      if (!isMounted || !opened || !panel || isServer) return;
      return attachMenuArrowNav(panel);
    }
  );

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div
          role="menu"
          data-animated
          data-state={ctx.isOpen() ? "open" : "closed"}
          ref={(el) => {
            menuRef = el;
            setPanelEl(el);
            ctx.setContent(el);
          }}
          style={{
            position: "fixed",
            left: `${coords().x}px`,
            top: `${coords().y}px`,
          }}
          class={_CN(
            "z-[110] min-w-[210px] rounded-lg border border-border-strong bg-bg-surface p-1.5 text-text-primary transition-[opacity,transform] duration-[160ms] ease-[var(--ease-out)] origin-top-left",
            visible() ? "opacity-100 scale-100" : "opacity-0 scale-[0.95] pointer-events-none",
            props.class,
            props.style
          )}
        >
          {props.children}
        </div>
      </Portal>
    </Show>
  );
}

export interface ContextMenuItemProps {
  disabled?: boolean;
  inset?: boolean;
  variant?: "default" | "destructive";
  onSelect?: () => void;
  onClick?: (e: MouseEvent) => void;
  children?: JSX.Element;
  class?: string;
}

export function ContextMenuItem(props: ContextMenuItemProps) {
  const ctx = useContextMenu();
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef, () => !props.disabled);
  });

  return (
    <button
      ref={btnRef}
      type="button"
      role="menuitem"
      disabled={props.disabled}
      onClick={(e) => {
        if (props.disabled) return;
        props.onSelect?.();
        props.onClick?.(e);
        ctx.close();
      }}
      class={_CN(
        "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        props.inset ? "pl-7" : "",
        props.variant === "destructive"
          ? "text-danger-subtle-text hover:bg-danger-subtle-bg"
          : "text-text-primary hover:bg-bg-surface-2 focus:bg-bg-surface-2",
        props.class
      )}
    >
      {props.children}
    </button>
  );
}

export interface ContextMenuCheckboxItemProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  children?: JSX.Element;
  class?: string;
}

export function ContextMenuCheckboxItem(props: ContextMenuCheckboxItemProps) {
  const ctx = useContextMenu();
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef, () => !props.disabled);
  });

  return (
    <button
      ref={btnRef}
      type="button"
      role="menuitemcheckbox"
      aria-checked={props.checked ? "true" : "false"}
      disabled={props.disabled}
      onClick={() => {
        if (props.disabled) return;
        props.onCheckedChange?.(!props.checked);
        ctx.close();
      }}
      class={_CN(
        "flex w-full items-center gap-2 rounded-md py-1.5 pr-2.5 pl-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-surface-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        props.class
      )}
    >
      <span class="flex h-3.5 w-3.5 shrink-0 items-center justify-center text-primary-500">
        <Show when={props.checked}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </Show>
      </span>
      <span class="flex-1 truncate">{props.children}</span>
    </button>
  );
}

export interface ContextMenuRadioGroupProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children?: JSX.Element;
}

export function ContextMenuRadioGroup(props: ContextMenuRadioGroupProps) {
  const [internal, setInternal] = createSignal(props.defaultValue ?? "");
  const value = () => (props.value !== undefined ? props.value : internal());

  const onValueChange = (val: string) => {
    if (props.value === undefined) setInternal(val);
    props.onValueChange?.(val);
  };

  return (
    <ContextMenuRadioContext value={{ value, onValueChange }}>
      <div role="group">{props.children}</div>
    </ContextMenuRadioContext>
  );
}

export interface ContextMenuRadioItemProps {
  value: string;
  disabled?: boolean;
  children?: JSX.Element;
  class?: string;
}

export function ContextMenuRadioItem(props: ContextMenuRadioItemProps) {
  const ctx = useContextMenu();
  const radioCtx = useContext(ContextMenuRadioContext);
  let btnRef: HTMLButtonElement | undefined;

  const isSelected = () => radioCtx?.value() === props.value;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef, () => !props.disabled);
  });

  return (
    <button
      ref={btnRef}
      type="button"
      role="menuitemradio"
      aria-checked={isSelected() ? "true" : "false"}
      disabled={props.disabled}
      onClick={() => {
        if (props.disabled) return;
        radioCtx?.onValueChange(props.value);
        ctx.close();
      }}
      class={_CN(
        "flex w-full items-center gap-2 rounded-md py-1.5 pr-2.5 pl-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-surface-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        props.class
      )}
    >
      <span class="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
        <Show when={isSelected()}>
          <span class="h-1.5 w-1.5 rounded-full bg-primary-500" />
        </Show>
      </span>
      <span class="flex-1 truncate">{props.children}</span>
    </button>
  );
}

/* ==========================================================================
   Cascading Submenu
   ========================================================================== */

export const ContextMenuSub: ParentComponent = (props) => {
  const [isOpen, setIsOpen] = createSignal(false);
  const [trigger, setTrigger] = createSignal<HTMLElement | undefined>();
  const [content, setContent] = createSignal<HTMLElement | undefined>();
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  const cancelClose = () => clearTimeout(closeTimer);
  const open = () => {
    cancelClose();
    setIsOpen(true);
  };
  const close = () => {
    cancelClose();
    setIsOpen(false);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer = setTimeout(() => setIsOpen(false), 140);
  };

  onCleanup(() => cancelClose());

  return (
    <ContextMenuSubContext
      value={{ isOpen, open, close, scheduleClose, cancelClose, trigger, content, setTrigger, setContent }}
    >
      {props.children}
    </ContextMenuSubContext>
  );
};

export function ContextMenuSubTrigger(props: {
  inset?: boolean;
  children?: JSX.Element;
  class?: string;
}) {
  const sub = useContextMenuSub();

  return (
    <button
      ref={(el) => sub.setTrigger(el)}
      type="button"
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={sub.isOpen() ? "true" : "false"}
      onMouseEnter={sub.open}
      onMouseLeave={sub.scheduleClose}
      onClick={(e) => {
        e.stopPropagation();
        if (sub.isOpen()) sub.close();
        else sub.open();
      }}
      class={_CN(
        "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-text-primary transition-colors hover:bg-bg-surface-2 cursor-pointer",
        props.inset ? "pl-7" : "",
        sub.isOpen() ? "bg-bg-surface-2" : "",
        props.class
      )}
    >
      <span class="truncate">{props.children}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-text-tertiary shrink-0" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

export function ContextMenuSubContent(props: { children?: JSX.Element; class?: string }) {
  const sub = useContextMenuSub();
  const [mounted, setMounted] = createSignal(false);
  const [visible, setVisible] = createSignal(false);
  const [panelEl, setPanelEl] = createSignal<HTMLDivElement>();

  createEffect(
    () => sub.isOpen(),
    (opened) => {
      if (opened) {
        setMounted(true);
        const frame = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(frame);
      }
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
        sub.setContent(undefined);
      }, 150);
      return () => clearTimeout(timer);
    }
  );

  createEffect(
    () => [sub.isOpen(), sub.trigger(), sub.content()] as const,
    ([opened, triggerEl, contentEl]) => {
      if (!opened || !triggerEl || !contentEl) return;
      return createFloatingPopper(() => triggerEl, () => contentEl, "right", 6);
    }
  );

  // WAI-ARIA Menu pattern keyboard contract (same one Radix's Menu follows).
  createEffect(
    () => [mounted(), sub.isOpen(), panelEl()] as const,
    ([isMounted, opened, panel]) => {
      if (!isMounted || !opened || !panel || isServer) return;
      return attachMenuArrowNav(panel);
    }
  );

  return (
    <Show when={mounted() && !isServer && typeof document !== "undefined"}>
      <Portal mount={document.body}>
        <div
          role="menu"
          data-context-submenu="true"
          data-animated
          ref={(el) => {
            setPanelEl(el);
            sub.setContent(el);
          }}
          onMouseEnter={sub.cancelClose}
          onMouseLeave={sub.scheduleClose}
          class={_CN(
            "z-[115] min-w-[180px] rounded-lg border border-border-strong bg-bg-surface p-1.5 text-text-primary transition-[opacity,transform] duration-[150ms] ease-[var(--ease-out)] origin-top-left",
            visible() ? "opacity-100 scale-100" : "opacity-0 scale-[0.95] pointer-events-none",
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
   Label, Separator, Shortcut, Group
   ========================================================================== */

export function ContextMenuLabel(props: { inset?: boolean; children?: JSX.Element; class?: string }) {
  return (
    <div
      class={_CN(
        "px-2.5 py-1 text-[11px] font-semibold text-text-tertiary",
        props.inset ? "pl-7" : "",
        props.class
      )}
    >
      {props.children}
    </div>
  );
}

export function ContextMenuSeparator(props: { class?: string }) {
  return <div role="separator" class={_CN("my-1 h-px bg-border-subtle", props.class)} />;
}

export function ContextMenuShortcut(props: { children?: JSX.Element; class?: string }) {
  return (
    <span class={_CN("ml-auto font-mono text-[10px] tracking-wider text-text-tertiary", props.class)}>
      {props.children}
    </span>
  );
}

export function ContextMenuGroup(props: { children?: JSX.Element; class?: string }) {
  return <div role="group" class={props.class}>{props.children}</div>;
}

export default ContextMenu;
