import { For, omit, ParentComponent, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveImageProps, PrimitiveSpanProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

type CardType = {
  children?: JSX.Element;
  style?: string;
};

const Card: ParentComponent<CardType> = (props) => {
  return <div class={_CN("rounded-md border border-border-subtle bg-bg-surface-2 text-text-primary", props?.style)}>{props?.children}</div>;
};

interface CardSubtitleBaseProps extends PrimitiveSpanProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
}
type CardSubtitleProps = PolymorphicComponent<CardSubtitleBaseProps, "span">;

const CardSubtitle = (props: CardSubtitleProps) => {
  const rest = omit(props, "children", "style", "ref", "as");

  return (
    <Dynamic component={props?.as || "span"} class={_CN("", props?.style)} ref={props?.ref} {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface CardImageBaseProps extends PrimitiveImageProps {
  style?: string;
}
type CardImageProps = PolymorphicComponent<CardImageBaseProps, "img">;

const CardImage = (props: CardImageProps) => {
  const rest = omit(props, "style");

  return <img class={_CN("w-6 h-6 flex items-center justify-center rounded-md cursor-pointer", props?.style)} {...rest} />;
};

export interface SectionCardProps {
  icon?: JSX.Element;
  title: string;
  headerAction?: JSX.Element;
  divided?: boolean;
  class?: string;
  bodyClass?: string;
  children?: JSX.Element;
}

/**
 * Reusable dark info-section card with an icon + title header and optional divider.
 */
const SectionCard = (props: SectionCardProps) => {
  const isDivided = () => props.divided ?? true;

  return (
    <div class={_CN("h-fit rounded bg-bg-surface border border-border-subtle text-text-primary p-3 min-w-0", props.class)}>
      <div
        class={_CN(
          "flex items-center justify-between gap-3",
          isDivided() && "border-b pb-3 border-border-subtle"
        )}>
        <div class="flex items-center justify-start gap-3 min-w-0">
          {props.icon}
          <span class="text-md font-medium truncate">{props.title}</span>
        </div>
        {props.headerAction}
      </div>
      <div class={_CN("text-text-secondary min-w-0", isDivided() ? "pt-2" : "", props.bodyClass)}>
        {props.children}
      </div>
    </div>
  );
};

export interface EventCardAttendee {
  name: string;
  avatarUrl?: string;
}

export interface EventCardProps {
  /** Event title (e.g. "Poolside Party"). */
  title: string;
  /** Formatted date string (e.g. "April 27"). */
  date: string;
  /** Formatted time string (e.g. "5:00 PM"). */
  time: string;
  /** Location string (e.g. "Los Angeles, CA"). */
  location: string;
  /** Revenue or metric value (e.g. "$5,790.00"). */
  amount: string;
  /** Sub-label next to the trend pill (defaults to "Today"). */
  trendLabel?: string;
  /** Trend percentage text (e.g. "6.5%"). */
  trendValue?: string;
  /** Visual direction of the trend pill. */
  trendDirection?: "up" | "flat" | "down";
  /** Optional attendee avatars shown as an overlapping stack. */
  attendees?: EventCardAttendee[];
  /** Extra attendee count text (e.g. "+45 more"). */
  extraAttendeesLabel?: string;
  /** Trailing text after extraAttendeesLabel (e.g. "are down"). */
  attendeeSuffix?: string;
  /** Optional status badge (e.g. "Draft"). */
  statusLabel?: string;
  /** Show the primary Publish action button in the footer. */
  showPublish?: boolean;
  /** Label for the publish button (defaults to "Publish"). */
  publishLabel?: string;
  /** Called when clicking "Edit Event". */
  onEdit?: () => void;
  /** Called when clicking "Copy Link". */
  onCopyLink?: () => void;
  /** Called when clicking "Publish". */
  onPublish?: () => void;
  /** Optional extra class on the card container. */
  class?: string;
}

/**
 * Rich event & revenue card with date/time metadata, overlapping attendees or draft badge,
 * right-aligned metric + trend pill, and footer action buttons.
 */
const EventCard = (props: EventCardProps) => {
  const direction = () => props.trendDirection ?? "flat";
  const isPositive = () => direction() === "up";
  const isNegative = () => direction() === "down";

  return (
    <div
      class={_CN(
        "w-full rounded-2xl border border-border bg-bg-surface p-5 text-text-primary shadow-xs transition-colors",
        props.class
      )}
    >
      <div class="flex items-start justify-between gap-4">
        {/* Left: Metadata & Title */}
        <div class="min-w-0 flex-1 space-y-2">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-tertiary">
            <span class="inline-flex items-center gap-1.5">
              <LucideIcon name="Calendar" size={13} />
              <span>{props.date}</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              <LucideIcon name="Clock" size={13} />
              <span>{props.time}</span>
            </span>
          </div>

          <h3 class="text-xl font-semibold tracking-tight text-text-primary truncate">
            {props.title}
          </h3>

          <div class="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <LucideIcon name="MapPin" size={13} class="text-text-tertiary shrink-0" />
            <span class="truncate">{props.location}</span>
          </div>

          {/* Attendees stack or Draft pill */}
          <Show when={(props.attendees?.length ?? 0) > 0}>
            <div class="flex items-center gap-2 pt-0.5">
              <div class="flex -space-x-2">
                <For each={props.attendees}>
                  {(person) => (
                    <Show
                      when={person.avatarUrl}
                      fallback={
                        <span
                          title={person.name}
                          class="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-bg-surface bg-primary-500/15 text-[10px] font-semibold text-primary-600 dark:text-primary-300"
                        >
                          {person.name.slice(0, 1).toUpperCase()}
                        </span>
                      }
                    >
                      {(url) => (
                        <img
                          src={url()}
                          alt={person.name}
                          class="h-6 w-6 rounded-full border-2 border-bg-surface object-cover"
                        />
                      )}
                    </Show>
                  )}
                </For>
              </div>
              <Show when={props.extraAttendeesLabel || props.attendeeSuffix}>
                <p class="text-xs text-text-secondary">
                  <Show when={props.extraAttendeesLabel}>
                    <span class="font-semibold text-text-primary">
                      {props.extraAttendeesLabel}
                    </span>{" "}
                  </Show>
                  <Show when={props.attendeeSuffix}>
                    <span class="text-text-tertiary">{props.attendeeSuffix}</span>
                  </Show>
                </p>
              </Show>
            </div>
          </Show>

          <Show when={props.statusLabel}>
            <div class="pt-0.5">
              <span class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg-base/70 px-2.5 py-1 text-xs font-medium text-text-secondary">
                <LucideIcon name="FileText" size={12} class="text-text-tertiary" />
                <span>{props.statusLabel}</span>
              </span>
            </div>
          </Show>
        </div>

        {/* Right: Amount & Trend */}
        <div class="shrink-0 text-right space-y-1.5">
          <div
            class={[
              "text-2xl font-semibold tracking-tight tabular-nums",
              {
                "text-emerald-500": isPositive(),
                "text-red-500": isNegative(),
                "text-text-primary": !isPositive() && !isNegative(),
              },
            ]}
          >
            {props.amount}
          </div>

          <Show when={props.trendValue}>
            <div class="inline-flex items-center justify-end gap-1.5 text-xs text-text-tertiary">
              <span>{props.trendLabel ?? "Today"}</span>
              <span
                class={[
                  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  {
                    "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400":
                      isPositive(),
                    "border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400":
                      isNegative(),
                    "border-border bg-bg-base/70 text-text-secondary":
                      !isPositive() && !isNegative(),
                  },
                ]}
              >
                <LucideIcon
                  name={isPositive() ? "TrendingUp" : "Minus"}
                  size={11}
                />
                <span>{props.trendValue}</span>
              </span>
            </div>
          </Show>
        </div>
      </div>

      {/* Footer Actions */}
      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => props.onEdit?.()}
            class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-base/60 px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            <LucideIcon name="Pencil" size={13} class="text-text-secondary" />
            <span>Edit Event</span>
          </button>

          <Show when={props.showPublish}>
            <button
              type="button"
              onClick={() => props.onCopyLink?.()}
              class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-base/60 px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <LucideIcon name="Copy" size={13} class="text-text-secondary" />
              <span>Copy Link</span>
            </button>
          </Show>
        </div>

        <Show
          when={props.showPublish}
          fallback={
            <button
              type="button"
              onClick={() => props.onCopyLink?.()}
              class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-base/60 px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <LucideIcon name="Copy" size={13} class="text-text-secondary" />
              <span>Copy Link</span>
            </button>
          }
        >
          <button
            type="button"
            onClick={() => props.onPublish?.()}
            class="inline-flex items-center gap-1.5 rounded-xl bg-text-primary px-3.5 py-1.5 text-xs font-medium text-bg-base hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LucideIcon name="SquarePen" size={13} />
            <span>{props.publishLabel ?? "Publish"}</span>
          </button>
        </Show>
      </div>
    </div>
  );
};

export { Card, CardSubtitle, CardImage, SectionCard, EventCard };
