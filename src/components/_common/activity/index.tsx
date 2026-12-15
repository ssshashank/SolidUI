import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon, type LucideIconName } from "../../_icons/lucide";

export type ActivityItemType = "add" | "comment" | "file" | "mention" | "reaction" | "status";

export type ActivityIconTone = "green" | "pink" | "blue" | "amber" | "red" | "neutral";

const TYPE_ICON: Record<ActivityItemType, LucideIconName> = {
  add: "Plus",
  comment: "MessageSquare",
  file: "FileText",
  mention: "AtSign",
  reaction: "Heart",
  status: "CircleCheck",
};

const TYPE_TONE: Record<ActivityItemType, ActivityIconTone> = {
  add: "green",
  comment: "pink",
  file: "green",
  mention: "blue",
  reaction: "red",
  status: "amber",
};

const TONE_CLASSES: Record<ActivityIconTone, string> = {
  green: "bg-emerald-500/15 text-emerald-500",
  pink: "bg-pink-500/15 text-pink-500",
  blue: "bg-blue-500/15 text-blue-500",
  amber: "bg-amber-500/15 text-amber-500",
  red: "bg-red-500/15 text-red-500",
  neutral: "bg-bg-surface-3 text-text-secondary",
};

export interface ActivityFile {
  /** File display name. */
  name: string;
  /** Formatted file size (e.g. "24MB"). */
  size: string;
}

export interface ActivityItem {
  /** Stable identifier for the entry. */
  id: string;
  /** Determines the default icon/tone unless overridden. */
  type: ActivityItemType;
  /** Actor name shown in the header. */
  author: string;
  /** Formatted relative time (e.g. "2 min ago"). */
  timestamp: string;
  /** Supporting line under the author (e.g. "has commented on your video"). */
  description: string;
  /** Marks the entry with an unread indicator dot. */
  unread?: boolean;
  /** Optional message bubble body (used for comment-style entries). */
  message?: string;
  /** Optional attached file row. */
  file?: ActivityFile;
  /** Shows Reply/Dismiss actions under the message bubble. */
  showActions?: boolean;
  /** Overrides the default icon for this entry's type. */
  icon?: LucideIconName;
  /** Overrides the default icon tone/color for this entry's type. */
  iconTone?: ActivityIconTone;
}

export interface ActivityProps {
  /** Ordered list of activity entries, newest first. */
  items: ActivityItem[];
  /** Label for the reply action button (defaults to "Replay"). */
  replyLabel?: string;
  /** Label for the dismiss action button (defaults to "Dismiss"). */
  dismissLabel?: string;
  /** Called when the reply action is clicked for an entry. */
  onReply?: (item: ActivityItem) => void;
  /** Called when the dismiss action is clicked for an entry. */
  onDismiss?: (item: ActivityItem) => void;
  /** Called when an entry's file row overflow menu is clicked. */
  onFileMenu?: (item: ActivityItem) => void;
  /** Optional extra class on the outer container. */
  class?: string;
}

export function Activity(props: ActivityProps): JSX.Element {
  return (
    <div role="feed" aria-label="Activity" class={_CN("mx-auto flex w-full max-w-md flex-col", props.class)}>
      <For each={props.items}>
        {(item, index) => {
          const tone = item.iconTone ?? TYPE_TONE[item.type];
          const iconName = item.icon ?? TYPE_ICON[item.type];
          const isLast = () => index() === props.items.length - 1;

          return (
            <div class="relative flex gap-3 pb-6 last:pb-0">
              <Show when={!isLast()}>
                <span aria-hidden="true" class="absolute left-4 top-9 bottom-0 w-px -translate-x-1/2 bg-border-subtle" />
              </Show>

              <span
                class={_CN(
                  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  TONE_CLASSES[tone]
                )}
              >
                <LucideIcon name={iconName} size={14} />
              </span>

              <div class="min-w-0 flex-1 pt-0.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <span class="font-medium text-text-primary">{item.author}</span>{" "}
                    <span class="text-xs text-text-tertiary">{item.timestamp}</span>
                  </div>
                  <Show when={item.unread}>
                    <span aria-label="Unread" class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  </Show>
                </div>
                <p class="text-sm text-text-secondary">{item.description}</p>

                <Show when={item.message}>
                  <div class="mt-2 rounded-xl bg-bg-surface-2 px-3.5 py-2.5 text-sm text-text-primary">
                    {item.message}
                  </div>
                </Show>

                <Show when={item.showActions}>
                  <div class="mt-2 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => props.onReply?.(item)}
                      class="cursor-pointer rounded-full bg-text-primary px-4 py-1.5 text-sm font-medium text-bg-surface hover:opacity-90"
                    >
                      {props.replyLabel ?? "Replay"}
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDismiss?.(item)}
                      class="cursor-pointer text-sm font-medium text-text-secondary hover:text-text-primary"
                    >
                      {props.dismissLabel ?? "Dismiss"}
                    </button>
                  </div>
                </Show>

                <Show when={item.file}>
                  {(file) => (
                    <div class="mt-2 flex items-center gap-2.5 rounded-xl bg-bg-surface-2 px-3 py-2.5">
                      <LucideIcon name="File" size={16} class="shrink-0 text-text-tertiary" />
                      <span class="min-w-0 flex-1 truncate text-sm text-text-primary">{file().name}</span>
                      <span class="shrink-0 text-xs text-text-tertiary">{file().size}</span>
                      <button
                        type="button"
                        aria-label="File actions"
                        onClick={() => props.onFileMenu?.(item)}
                        class="shrink-0 cursor-pointer rounded-md p-1 text-text-tertiary hover:bg-bg-surface-3 hover:text-text-primary"
                      >
                        <LucideIcon name="MoreHorizontal" size={14} />
                      </button>
                    </div>
                  )}
                </Show>
              </div>
            </div>
          );
        }}
      </For>
    </div>
  );
}

export default Activity;
