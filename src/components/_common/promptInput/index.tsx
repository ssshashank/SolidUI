import {
  createContext,
  createEffect,
  createSignal,
  createUniqueId,
  For,
  omit,
  onCleanup,
  onSettled,
  Show,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import type { PrimitiveButtonProps, PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { attachMotionPress, motionPop } from "../../../utils/motion";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "../dropdown";
import { Spinner } from "../spinner";
import {
  PromptInputContext,
  usePromptInputAttachments,
  usePromptInputController,
  type PromptAttachment,
  type PromptInputControllerValue,
  type PromptInputMessage,
  type PromptInputStatus,
} from "./context";

export type {
  PromptAttachment,
  PromptInputAttachmentsContextValue,
  PromptInputControllerValue,
  PromptInputMessage,
  PromptInputStatus,
} from "./context";
export { usePromptInputAttachments, usePromptInputController } from "./context";

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const rules = accept
    .split(",")
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;

  const fileType = (file.type || "").toLowerCase();
  const fileName = file.name.toLowerCase();

  return rules.some((rule) => {
    if (rule.startsWith(".")) return fileName.endsWith(rule);
    if (rule.endsWith("/*")) return fileType.startsWith(rule.slice(0, -1));
    return fileType === rule;
  });
}

export interface PromptInputProviderProps {
  initialInput?: string;
  initialAttachments?: PromptAttachment[];
  children?: JSX.Element;
}

export const PromptInputProvider: ParentComponent<PromptInputProviderProps> = (props) => {
  const [text, setText] = createSignal(props.initialInput ?? "");
  const [files, setFiles] = createSignal<PromptAttachment[]>(props.initialAttachments ?? []);
  let triggerOpenDialog: (() => void) | undefined;

  const add = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;
    const next: PromptAttachment[] = arr.map((file) => ({
      id: `att-${createUniqueId()}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      url: file.type.startsWith("image/") && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(file)
        : undefined,
    }));
    setFiles((prev) => [...prev, ...next]);
  };

  const remove = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.url && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  const clear = () => {
    setFiles((prev) => {
      for (const item of prev) {
        if (item.url && typeof URL.revokeObjectURL === "function") {
          URL.revokeObjectURL(item.url);
        }
      }
      return [];
    });
  };

  onCleanup(() => {
    clear();
  });

  const value: PromptInputControllerValue = {
    text,
    setText,
    clearText: () => setText(""),
    attachments: {
      files,
      add,
      remove,
      clear,
      openFileDialog: () => triggerOpenDialog?.(),
    },
    isDragging: () => false,
    disabled: () => false,
    submitForm: () => {},
  };

  // Expose internal registration hook via symbol-free closure if needed by nested PromptInput
  (value as PromptInputControllerValue & { _registerDialog?: (fn: () => void) => void })._registerDialog = (
    fn: () => void
  ) => {
    triggerOpenDialog = fn;
  };

  return <PromptInputContext value={value}>{props.children}</PromptInputContext>;
};

export interface PromptInputProps {
  onSubmit?: (message: PromptInputMessage, event: SubmitEvent) => void | Promise<void>;
  onError?: (error: { code: "max_files" | "max_file_size" | "accept"; message: string }) => void;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  globalDrop?: boolean;
  disabled?: boolean;
  syncHiddenInput?: boolean;
  class?: string;
  style?: string;
  children?: JSX.Element;
}

export function PromptInput(props: PromptInputProps) {
  const [text, setText] = createSignal("");
  const [files, setFiles] = createSignal<PromptAttachment[]>([]);
  const [isDragging, setIsDragging] = createSignal(false);

  let formRef: HTMLFormElement | undefined;
  let fileInputRef: HTMLInputElement | undefined;

  const add = (incoming: FileList | File[]) => {
    if (props.disabled) return;
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const allowMultiple = props.multiple ?? true;
    const maxFiles = props.maxFiles;
    const maxFileSize = props.maxFileSize;
    const accept = props.accept;

    const accepted: PromptAttachment[] = [];
    const currentCount = files().length;

    for (const file of list) {
      if (!matchesAccept(file, accept)) {
        props.onError?.({
          code: "accept",
          message: `File "${file.name}" does not match accepted types (${accept}).`,
        });
        continue;
      }
      if (maxFileSize !== undefined && file.size > maxFileSize) {
        props.onError?.({
          code: "max_file_size",
          message: `File "${file.name}" exceeds max size (${formatBytes(maxFileSize)}).`,
        });
        continue;
      }
      if (maxFiles !== undefined && currentCount + accepted.length >= maxFiles) {
        props.onError?.({
          code: "max_files",
          message: `Maximum of ${maxFiles} attachment${maxFiles === 1 ? "" : "s"} allowed.`,
        });
        break;
      }

      accepted.push({
        id: `att-${createUniqueId()}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type || "application/octet-stream",
        url:
          file.type.startsWith("image/") && typeof URL.createObjectURL === "function"
            ? URL.createObjectURL(file)
            : undefined,
      });

      if (!allowMultiple) break;
    }

    if (accepted.length === 0) return;

    if (!allowMultiple) {
      clear();
      setFiles([accepted[0]]);
    } else {
      setFiles((prev) => [...prev, ...accepted]);
    }
  };

  const remove = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.url && typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const clear = () => {
    setFiles((prev) => {
      for (const item of prev) {
        if (item.url && typeof URL.revokeObjectURL === "function") {
          URL.revokeObjectURL(item.url);
        }
      }
      return [];
    });
  };

  const openFileDialog = () => {
    if (props.disabled) return;
    fileInputRef?.click();
  };

  const submitForm = () => {
    if (props.disabled) return;
    if (typeof formRef?.requestSubmit === "function") {
      formRef.requestSubmit();
    } else {
      formRef?.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    }
  };

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (props.disabled) return;
    const message: PromptInputMessage = {
      text: text(),
      files: files(),
    };
    props.onSubmit?.(message, e);
  };

  // Optional global document drag-and-drop support
  createEffect(
    () => Boolean(props.globalDrop && !props.disabled),
    (enabled) => {
      if (!enabled || typeof document === "undefined") return;
      let dragDepth = 0;

      const onDragEnter = (e: DragEvent) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          dragDepth++;
          setIsDragging(true);
        }
      };
      const onDragOver = (e: DragEvent) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
        }
      };
      const onDragLeave = () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) setIsDragging(false);
      };
      const onDrop = (e: DragEvent) => {
        dragDepth = 0;
        setIsDragging(false);
        if (e.dataTransfer?.files?.length) {
          e.preventDefault();
          add(e.dataTransfer.files);
        }
      };

      document.addEventListener("dragenter", onDragEnter);
      document.addEventListener("dragover", onDragOver);
      document.addEventListener("dragleave", onDragLeave);
      document.addEventListener("drop", onDrop);

      return () => {
        document.removeEventListener("dragenter", onDragEnter);
        document.removeEventListener("dragover", onDragOver);
        document.removeEventListener("dragleave", onDragLeave);
        document.removeEventListener("drop", onDrop);
      };
    }
  );

  onCleanup(() => {
    clear();
  });

  const controller: PromptInputControllerValue = {
    text,
    setText,
    clearText: () => setText(""),
    attachments: {
      files,
      add,
      remove,
      clear,
      openFileDialog,
    },
    isDragging,
    disabled: () => Boolean(props.disabled),
    submitForm,
  };

  return (
    <PromptInputContext value={controller}>
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        onDragOver={(e) => {
          if (!props.disabled && e.dataTransfer?.types?.includes("Files")) {
            e.preventDefault();
            setIsDragging(true);
          }
        }}
        onDragLeave={(e) => {
          const next = e.relatedTarget as Node | null;
          if (!next || !e.currentTarget.contains(next)) {
            setIsDragging(false);
          }
        }}
        onDrop={(e) => {
          setIsDragging(false);
          if (props.disabled) return;
          if (e.dataTransfer?.files?.length) {
            e.preventDefault();
            e.stopPropagation();
            add(e.dataTransfer.files);
          }
        }}
        class={_CN(
          "relative flex w-full flex-col overflow-hidden rounded-xl border bg-bg-surface text-text-primary transition-[border-color,background-color] duration-[150ms] ease-[var(--ease-out)]",
          isDragging()
            ? "border-primary-500 bg-primary-subtle-bg/30"
            : "border-border focus-within:border-primary-500",
          props.disabled ? "opacity-60 pointer-events-none" : "",
          props.class,
          props.style
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          class="sr-only"
          tabindex={-1}
          aria-hidden="true"
          accept={props.accept}
          multiple={props.multiple ?? true}
          onChange={(e) => {
            const list = e.currentTarget.files;
            if (list && list.length > 0) {
              add(list);
            }
            e.currentTarget.value = "";
          }}
        />
        {props.children}
      </form>
    </PromptInputContext>
  );
}

export interface PromptInputHeaderProps extends PrimitiveDivProps {
  children?: JSX.Element;
  style?: string;
}

export function PromptInputHeader(props: PromptInputHeaderProps) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div
      class={_CN(
        "flex flex-wrap items-center gap-2 border-b border-border-subtle px-4 py-2.5 text-xs text-text-secondary",
        props.class,
        props.style
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export interface PromptInputBodyProps extends PrimitiveDivProps {
  children?: JSX.Element;
  style?: string;
}

export function PromptInputBody(props: PromptInputBodyProps) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div class={_CN("flex flex-col gap-2 px-4 pt-3.5 pb-2", props.class, props.style)} {...rest}>
      {props.children}
    </div>
  );
}

export interface PromptInputFooterProps extends PrimitiveDivProps {
  children?: JSX.Element;
  style?: string;
}

export function PromptInputFooter(props: PromptInputFooterProps) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div
      class={_CN(
        "flex items-center justify-between gap-3 px-3.5 pb-3 pt-1.5",
        props.class,
        props.style
      )}
      {...rest}
    >
      {props.children}
    </div>
  );
}

export interface PromptInputToolsProps extends PrimitiveDivProps {
  children?: JSX.Element;
  style?: string;
}

export function PromptInputTools(props: PromptInputToolsProps) {
  const rest = omit(props, "children", "class", "style");
  return (
    <div class={_CN("flex flex-wrap items-center gap-1", props.class, props.style)} {...rest}>
      {props.children}
    </div>
  );
}

export interface PromptInputTextareaProps {
  value?: string;
  onInput?: (value: string, event: InputEvent) => void;
  onChange?: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  rows?: number;
  maxHeight?: number;
  submitOnEnter?: boolean;
  class?: string;
  style?: string;
  "aria-label"?: string;
}

export function PromptInputTextarea(props: PromptInputTextareaProps) {
  const ctx = usePromptInputController();
  let textareaRef: HTMLTextAreaElement | undefined;

  const isControlled = () => props.value !== undefined;
  const currentValue = () => (isControlled() ? props.value ?? "" : ctx.text());

  const resize = () => {
    if (!textareaRef) return;
    textareaRef.style.height = "auto";
    const maxH = props.maxHeight ?? 192;
    const nextH = Math.min(textareaRef.scrollHeight, maxH);
    textareaRef.style.height = `${nextH}px`;
    textareaRef.style.overflowY = textareaRef.scrollHeight > maxH ? "auto" : "hidden";
  };

  createEffect(
    () => currentValue(),
    () => {
      resize();
    }
  );

  onSettled(() => {
    resize();
  });

  const handleKeyDown = (e: KeyboardEvent) => {
    props.onKeyDown?.(e);
    if (e.defaultPrevented) return;

    const shouldSubmitOnEnter = props.submitOnEnter ?? true;
    if (shouldSubmitOnEnter && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      ctx.submitForm();
    }
  };

  const handlePaste = (e: ClipboardEvent) => {
    const clipboardFiles = e.clipboardData?.files;
    if (clipboardFiles && clipboardFiles.length > 0) {
      e.preventDefault();
      ctx.attachments.add(clipboardFiles);
    }
  };

  return (
    <textarea
      ref={textareaRef}
      name={props.name ?? "message"}
      rows={props.rows ?? 1}
      disabled={props.disabled || ctx.disabled()}
      value={currentValue()}
      placeholder={props.placeholder ?? "Ask anything or type a prompt..."}
      aria-label={props["aria-label"] ?? props.placeholder ?? "Prompt input"}
      onInput={(e) => {
        const nextVal = e.currentTarget.value;
        if (!isControlled()) {
          ctx.setText(nextVal);
        }
        props.onInput?.(nextVal, e);
        props.onChange?.(nextVal);
        resize();
      }}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      class={_CN(
        "min-h-[52px] w-full resize-none border-0 bg-transparent px-0.5 py-1.5 text-sm leading-relaxed text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-0 disabled:cursor-not-allowed",
        props.class,
        props.style
      )}
    />
  );
}

export interface PromptInputAttachmentProps {
  data: PromptAttachment;
  onRemove?: (id: string) => void;
  class?: string;
}

export function PromptInputAttachment(props: PromptInputAttachmentProps) {
  const attachments = usePromptInputAttachments();
  const popRef = motionPop();

  const isImage = () => props.data.type.startsWith("image/") && Boolean(props.data.url);
  const sizeLabel = () => formatBytes(props.data.size);

  return (
    <div
      ref={popRef}
      class={_CN(
        "group relative inline-flex max-w-[220px] items-center gap-2 rounded-lg border border-border bg-bg-surface-2 px-2 py-1.5 text-xs text-text-primary",
        props.class
      )}
    >
      <Show
        when={isImage()}
        fallback={
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-bg-surface-3 text-text-secondary">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </span>
        }
      >
        <img
          src={props.data.url}
          alt={props.data.name}
          class="h-6 w-6 shrink-0 rounded object-cover border border-border-subtle"
        />
      </Show>

      <div class="min-w-0 flex-1">
        <p class="truncate font-medium text-text-primary leading-tight">{props.data.name}</p>
        <Show when={sizeLabel()}>
          <p class="truncate text-[10px] text-text-tertiary leading-tight">{sizeLabel()}</p>
        </Show>
      </div>

      <button
        type="button"
        aria-label={`Remove ${props.data.name}`}
        onClick={() => (props.onRemove ? props.onRemove(props.data.id) : attachments.remove(props.data.id))}
        class="flex h-4 w-4 shrink-0 items-center justify-center rounded text-text-tertiary transition-colors hover:bg-bg-surface-3 hover:text-text-primary cursor-pointer"
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>
    </div>
  );
}

export interface PromptInputAttachmentsProps {
  children?: (attachment: PromptAttachment, remove: (id: string) => void) => JSX.Element;
  class?: string;
}

export function PromptInputAttachments(props: PromptInputAttachmentsProps) {
  const attachments = usePromptInputAttachments();

  return (
    <Show when={attachments.files().length > 0}>
      <div class={_CN("flex flex-wrap items-center gap-1.5 pb-1", props.class)}>
        <For each={attachments.files()}>
          {(file) =>
            props.children ? (
              props.children(file, attachments.remove)
            ) : (
              <PromptInputAttachment data={file} />
            )
          }
        </For>
      </div>
    </Show>
  );
}

export interface PromptInputButtonProps extends PrimitiveButtonProps {
  variant?: "ghost" | "outline" | "active";
  size?: "sm" | "icon";
  tooltip?: string;
  children?: JSX.Element;
  style?: string;
}

export function PromptInputButton(props: PromptInputButtonProps) {
  const rest = omit(props, "variant", "size", "tooltip", "children", "class", "style");
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef, () => !props.disabled);
  });

  const variantClass = () => {
    if (props.variant === "active") {
      return "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300";
    }
    if (props.variant === "outline") {
      return "border-border bg-bg-surface-2 text-text-secondary hover:border-border-strong hover:text-text-primary";
    }
    return "border-transparent bg-transparent text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary";
  };

  const sizeClass = () =>
    props.size === "icon" || (!props.size && !props.children)
      ? "h-7 w-7 px-0"
      : "h-7 px-2 gap-1.5";

  return (
    <button
      ref={btnRef}
      type="button"
      title={props.tooltip ?? props.title}
      class={_CN(
        "inline-flex items-center justify-center rounded-md border text-xs font-medium transition-[background-color,color,border-color] duration-[140ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        variantClass(),
        sizeClass(),
        props.class,
        props.style
      )}
      {...rest}
    >
      {props.children}
    </button>
  );
}

export interface PromptInputSubmitProps extends PrimitiveButtonProps {
  status?: PromptInputStatus;
  onStop?: () => void;
  allowEmptySubmit?: boolean;
  hasText?: Accessor<boolean> | boolean;
  children?: JSX.Element;
  style?: string;
}

export function PromptInputSubmit(props: PromptInputSubmitProps) {
  const ctx = usePromptInputController();
  const rest = omit(props, "status", "onStop", "allowEmptySubmit", "hasText", "children", "class", "style", "disabled", "onClick");
  let btnRef: HTMLButtonElement | undefined;

  onSettled(() => {
    if (btnRef) return attachMotionPress(btnRef, () => !isDisabled());
  });

  const status = () => props.status ?? "ready";
  const isStreaming = () => status() === "streaming";
  const isSubmitted = () => status() === "submitted";
  const isError = () => status() === "error";

  const hasContent = () => {
    if (typeof props.hasText === "function") return props.hasText();
    if (typeof props.hasText === "boolean") return props.hasText;
    return ctx.text().trim().length > 0 || ctx.attachments.files().length > 0;
  };

  const isDisabled = () => {
    if (props.disabled || ctx.disabled()) return true;
    if (isStreaming() || isSubmitted()) return false;
    if (props.allowEmptySubmit) return false;
    return !hasContent();
  };

  return (
    <button
      ref={btnRef}
      type={isStreaming() ? "button" : "submit"}
      disabled={isDisabled()}
      aria-label={
        isStreaming()
          ? "Stop generating"
          : isSubmitted()
            ? "Submitting prompt"
            : isError()
              ? "Retry prompt"
              : "Send prompt"
      }
      onClick={(e) => {
        if (isStreaming()) {
          e.preventDefault();
          props.onStop?.();
        }
      }}
      class={_CN(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-medium transition-[background-color,color,border-color,opacity] duration-[150ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        isError()
          ? "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text hover:bg-danger-subtle-bg"
          : isStreaming()
            ? "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text hover:bg-warning-subtle-bg"
            : isSubmitted()
              ? "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text"
              : "border-primary-700/40 bg-primary-600 text-white hover:bg-primary-500",
        props.class,
        props.style
      )}
      {...rest}
    >
      <Show
        when={!props.children}
        fallback={props.children}
      >
        <Show when={isSubmitted()}>
          <Spinner size={14} class="text-info-subtle-text" />
        </Show>
        <Show when={isStreaming()}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="5" y="5" width="14" height="14" rx="2" />
          </svg>
        </Show>
        <Show when={isError()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </Show>
        <Show when={status() === "ready"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m5 12 7-7 7 7" />
            <path d="M12 19V5" />
          </svg>
        </Show>
      </Show>
    </button>
  );
}

/* ==========================================================================
   Action Menu helpers built on top of solidUI Dropdown
   ========================================================================== */

export const PromptInputActionMenu = Dropdown;

export function PromptInputActionMenuTrigger(props: { children?: JSX.Element; style?: string }) {
  return (
    <DropdownTrigger
      type="button"
      style={_CN(
        "w-auto inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg-surface-2 text-text-secondary hover:bg-bg-surface-3 hover:text-text-primary cursor-pointer",
        props.style
      )}
    >
      <Show
        when={props.children}
        fallback={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
        }
      >
        {props.children}
      </Show>
    </DropdownTrigger>
  );
}

export function PromptInputActionMenuContent(props: { children?: JSX.Element; style?: string; alignEnd?: boolean }) {
  return (
    <DropdownContent alignEnd={props.alignEnd} style={_CN("min-w-[180px] p-1", props.style)}>
      {props.children}
    </DropdownContent>
  );
}

export const PromptInputActionMenuItem = DropdownItem;

export function PromptInputActionAddAttachments(props: { label?: string; onClick?: () => void }) {
  const attachments = usePromptInputAttachments();
  return (
    <DropdownItem
      onClick={() => {
        attachments.openFileDialog();
        props.onClick?.();
      }}
      class="flex items-center gap-2 text-xs"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
      </svg>
      <span>{props.label ?? "Add photos or files"}</span>
    </DropdownItem>
  );
}

/* ==========================================================================
   Model / Option Select Dropdown for PromptInput Footer
   ========================================================================== */

interface PromptInputSelectContextValue {
  value: () => string;
  onValueChange: (val: string) => void;
}

const PromptInputSelectContext = createContext<PromptInputSelectContextValue | null>(null);

export interface PromptInputSelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children?: JSX.Element;
}

export function PromptInputSelect(props: PromptInputSelectProps) {
  const [internal, setInternal] = createSignal(props.defaultValue ?? "");
  const value = () => (props.value !== undefined ? props.value : internal());
  const onValueChange = (val: string) => {
    if (props.value === undefined) setInternal(val);
    props.onValueChange?.(val);
  };

  return (
    <PromptInputSelectContext value={{ value, onValueChange }}>
      <Dropdown>{props.children}</Dropdown>
    </PromptInputSelectContext>
  );
}

export function PromptInputSelectTrigger(props: { children?: JSX.Element; class?: string; style?: string }) {
  return (
    <DropdownTrigger
      type="button"
      style={_CN(
        "w-auto inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-bg-surface-2 px-2.5 text-xs font-medium text-text-primary transition-colors hover:border-border-strong hover:bg-bg-surface-3 cursor-pointer",
        props.class,
        props.style
      )}
    >
      <span>{props.children}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-text-tertiary shrink-0" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </DropdownTrigger>
  );
}

export function PromptInputSelectContent(props: { children?: JSX.Element; alignEnd?: boolean; class?: string; style?: string }) {
  return (
    <DropdownContent
      alignEnd={props.alignEnd}
      style={_CN("min-w-[200px] rounded-lg border border-border-strong bg-bg-surface p-1.5", props.class, props.style)}
    >
      {props.children}
    </DropdownContent>
  );
}

export function PromptInputSelectGroup(props: { children?: JSX.Element; class?: string }) {
  return <div class={_CN("py-0.5 not-last:border-b not-last:border-border-subtle not-last:pb-1.5 not-last:mb-1", props.class)}>{props.children}</div>;
}

export function PromptInputSelectLabel(props: { children?: JSX.Element; class?: string }) {
  return <div class={_CN("px-2.5 py-1 text-[11px] font-medium text-text-tertiary", props.class)}>{props.children}</div>;
}

export function PromptInputSelectItem(props: { value: string; children?: JSX.Element; class?: string }) {
  const selectCtx = useContext(PromptInputSelectContext);
  const isSelected = () => selectCtx?.value() === props.value;

  return (
    <DropdownItem
      onClick={() => selectCtx?.onValueChange(props.value)}
      class={_CN(
        "flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-xs transition-colors",
        isSelected()
          ? "bg-primary-subtle-bg text-primary-600 dark:text-primary-300 font-medium"
          : "text-text-primary hover:bg-bg-surface-2",
        props.class
      )}
    >
      <span class="truncate">{props.children}</span>
      <Show when={isSelected()}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </Show>
    </DropdownItem>
  );
}

export default PromptInput;
