import { useNavigate } from "@solidjs/router";
import { Component, For, Loading, omit, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { createMediaQuery } from "../../../reactive/createMediaQuery";
import { Button, ButtonProps, ButtonSize, ButtonVariant } from "../button";
import { SidebarPanelSkeleton } from "../skeleton";
import Tooltip from "../tooltip";

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: JSX.Element;
  component: Component<any>;
  navigateTo: string;
}

export interface SidebarProps {
  _navItems: SidebarNavItem[];
  isActiveRoutes: (path: string) => boolean;
  /** Optional custom navigation handler (prevents router navigation in previews/sandboxes). */
  onNavigate?: (path: string) => void;
  /** Optional class override for the outer aside container. */
  class?: string;
  /** Reusable action elements rendered right above the nav items (e.g. a Modal trigger button). */
  topActions?: JSX.Element;
  /** Reusable action elements (e.g. Modal.Root + Modal.Trigger as={SidebarButton}) pinned to the rail footer. */
  actions?: JSX.Element;
  /** Optional footer slot rendered below actions at the bottom of the sidebar rail. */
  footer?: JSX.Element;
}

export interface SidebarButtonProps extends Omit<ButtonProps, "title"> {
  title?: string;
  placement?: "top" | "bottom" | "left" | "right";
  variant?: ButtonVariant;
  size?: ButtonSize;
  active?: boolean;
  loading?: boolean;
  class?: string;
  ref?: (el: HTMLElement) => void;
  children?: JSX.Element;
}

/**
 * Reusable icon-rail button built on top of `Button` and `Tooltip`.
 * Works standalone (`onClick`) or directly as `<Modal.Trigger as={SidebarButton} />`.
 */
export function SidebarButton(props: SidebarButtonProps) {
  const rest = omit(props, "title", "placement", "variant", "size", "active", "class", "ref", "children");

  return (
    <Tooltip as="div" title={props.title} placement={props.placement ?? "right"}>
      <Button
        variant={props.variant ?? "ghost"}
        size={props.size ?? "icon"}
        ref={props.ref}
        aria-label={props["aria-label"] ?? props.title}
        class={_CN(
          "flex h-11 w-11 items-center justify-center rounded transition-all",
          props.active
            ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 opacity-100"
            : "opacity-70 hover:opacity-100 text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary",
          props.class
        )}
        {...rest}>
        {props.children}
      </Button>
    </Tooltip>
  );
}

export function Sidebar(props: SidebarProps) {
  const navigate = useNavigate();
  const isDesktop = createMediaQuery("(min-width: 768px)");
  const activeItem = () => props._navItems.find((item) => props.isActiveRoutes(item.navigateTo));
  const activeDesktopItem = () => (isDesktop() ? activeItem() : undefined);

  const handleNavigate = (path: string) => {
    if (props.onNavigate) {
      props.onNavigate(path);
    } else {
      navigate(path);
    }
  };

  return (
    <aside class={_CN("w-0 md:w-[400px] shrink-0 h-[calc(100vh-30px)] flex flex-col md:flex-row md:h-[calc(100vh-20px)]", props.class)}>
      <div
        class="fixed bottom-10 rounded-md left-0 w-fit mx-auto right-0 z-50 h-fit flex flex-row items-center bg-bg-surface/90 justify-center p-1 gap-1 backdrop-blur-lg border border-border
          md:relative md:top-0 md:bottom-0 md:bg-transparent md:w-[60px] md:flex-col md:justify-between md:h-full md:border-y-0 md:border-l-0 md:border-r md:border-border-subtle md:rounded-none md:px-0 md:py-1">
        <div>
          <header class="hidden md:flex mb-4 items-center justify-center">
            <Tooltip as="span" title="solidUI" onClick={() => handleNavigate("/")} class="cursor-pointer">
              <div class="flex size-10 items-center justify-center rounded bg-primary-600 text-white font-extrabold text-lg">
                S
              </div>
            </Tooltip>
          </header>
          <div class="md:w-full items-center flex flex-row md:flex-col">
            <ul class="flex flex-row md:flex-col md:justify-start gap-1">
              <For each={props._navItems}>
                {(item) => (
                  <Tooltip
                    onClick={() => handleNavigate(item.navigateTo)}
                    title={item.label}
                    as="li"
                    class={[
                      "flex h-11 w-11 items-center justify-center rounded transition-all cursor-pointer",
                      props.isActiveRoutes(item.navigateTo)
                        ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 opacity-100"
                        : "opacity-65 hover:opacity-100 text-text-secondary hover:bg-bg-surface-2",
                    ]}>
                    {item.icon}
                  </Tooltip>
                )}
              </For>
            </ul>
          </div>
          <Show when={props.actions}>
            <div class="flex flex-row md:flex-col items-center gap-1 md:mt-auto md:pt-2 md:border-t md:border-border-subtle">
              {props.actions}
            </div>
          </Show>
        </div>
        <Show when={props.topActions || props.footer}>
          <div class="hidden md:flex flex-col items-center gap-1">
            {props.topActions}
            {props.footer}
          </div>
        </Show>
      </div>
      <div class="hidden md:block flex-1 h-full overflow-y-auto pb-16 md:pb-0">
        <Show when={activeDesktopItem()} keyed>
          {(item) => (
            <Loading fallback={<div class="p-3"><SidebarPanelSkeleton /></div>}>
              <Dynamic component={item.component} label={item.label ?? ""} />
            </Loading>
          )}
        </Show>
      </div>
    </aside>
  );
}
