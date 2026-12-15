import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  onSettled,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { createOutsideClick } from "../../../reactive/createOutsideClick";
import { LucideIcon } from "../../_icons/lucide";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "../dropdown";

export type TextEditorBlockStyle =
  | "Body 1"
  | "Body 2"
  | "Heading 1"
  | "Heading 2"
  | "Heading 3"
  | "Quote"
  | "Code";

export type TextEditorFormat =
  | "bold"
  | "italic"
  | "underline"
  | "unorderedList"
  | "orderedList"
  | "blockquote"
  | "code";

export interface TextEditorAttachment {
  id: string;
  name: string;
  url?: string;
  status?: "uploading" | "done" | "error";
  progress?: number;
}

export interface TextEditorMention {
  id: string;
  label: string;
  handle: string;
  avatar?: string;
}

export interface TextEditorSubmitPayload {
  html: string;
  text: string;
  blockStyle: TextEditorBlockStyle;
  attachments: TextEditorAttachment[];
  sendMode?: "now" | "schedule" | "resolve";
}

export interface TextEditorProps {
  /** Initial HTML content rendered inside the editable surface. */
  initialHtml?: string;
  /** Controlled or initial plain text fallback if initialHtml is not provided. */
  placeholder?: string;
  /** Initial block style shown in the toolbar dropdown. */
  initialBlockStyle?: TextEditorBlockStyle;
  /** Initially active inline/block formatting keys. */
  initialFormats?: TextEditorFormat[];
  /** Controlled or initial attachments list. */
  attachments?: TextEditorAttachment[];
  /** Mention suggestions triggered when typing `@` or via the menu. */
  mentions?: TextEditorMention[];
  /** Quick emojis available in the emoji picker. */
  emojis?: string[];
  /** Disable all interactive controls. */
  disabled?: boolean;
  /** Called whenever editor HTML or plain text changes. */
  onChange?: (payload: { html: string; text: string }) => void;
  /** Called when the send button (or Cmd/Ctrl+Enter) is triggered. */
  onSend?: (payload: TextEditorSubmitPayload) => void;
  /** Called when the delete/clear button is clicked. */
  onClear?: () => void;
  /** Called when new files are attached via the `+` button. */
  onAttachFiles?: (files: File[]) => void;
  /** Called when an attachment thumbnail is removed. */
  onRemoveAttachment?: (id: string) => void;
  /** Called when the microphone button is clicked. */
  onVoiceClick?: (recording: boolean) => void;
  /** Called when the video button is clicked. */
  onVideoClick?: () => void;
  /** Called when the AI sparkles button is clicked. */
  onAiAssist?: (currentText: string) => void;
  /** Optional class override on the outer card. */
  class?: string;
  /** Accessible label for the editor region. */
  "aria-label"?: string;
}

const DEFAULT_BLOCK_STYLES: { label: TextEditorBlockStyle; tag: string }[] = [
  { label: "Body 1", tag: "p" },
  { label: "Body 2", tag: "p" },
  { label: "Heading 1", tag: "h1" },
  { label: "Heading 2", tag: "h2" },
  { label: "Heading 3", tag: "h3" },
  { label: "Quote", tag: "blockquote" },
  { label: "Code", tag: "pre" },
];

const DEFAULT_EMOJIS = ["😊", "😃", "👍", "🔥", "🎉", "❤️", "🚀", "👀", "✅"];

const DEFAULT_MENTIONS: TextEditorMention[] = [
  { id: "oliviarox", label: "Olivia Rox", handle: "oliviarox" },
  { id: "shekhar", label: "Shekhar S", handle: "shekhar" },
  { id: "alex", label: "Alex Chen", handle: "alex" },
  { id: "maya", label: "Maya Rao", handle: "maya" },
];

function execRichCommand(command: string, value?: string) {
  if (typeof document === "undefined" || typeof document.execCommand !== "function") {
    return;
  }
  try {
    document.execCommand(command, false, value);
  } catch {
    // JSDOM or restricted environments may not implement execCommand
  }
}

function createMentionHtml(handle: string): string {
  const safe = handle.replace(/[<>&"']/g, "");
  return `<span data-mention="${safe}" contenteditable="false" class="inline-flex items-center rounded-md bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 text-[0.92em] font-medium mx-0.5 select-all">@${safe}</span>&nbsp;`;
}

export function TextEditor(props: TextEditorProps): JSX.Element {
  const editorId = createUniqueId();
  let editorRef: HTMLDivElement | undefined;
  let editorBodyRef: HTMLDivElement | undefined;
  let fileInputRef: HTMLInputElement | undefined;
  const [editorEl, setEditorEl] = createSignal<HTMLElement | undefined>(undefined);
  const [emojiTriggerEl, setEmojiTriggerEl] = createSignal<HTMLElement | undefined>(undefined);
  const [emojiMenuEl, setEmojiMenuEl] = createSignal<HTMLElement | undefined>(undefined);
  const [mentionMenuEl, setMentionMenuEl] = createSignal<HTMLElement | undefined>(undefined);
  const [mentionPos, setMentionPos] = createSignal<{ top: number; left: number }>({
    top: 40,
    left: 40,
  });

  const [blockStyle, setBlockStyle] = createSignal<TextEditorBlockStyle>(
    props.initialBlockStyle ?? "Body 1"
  );
  const [activeFormats, setActiveFormats] = createSignal<Set<TextEditorFormat>>(
    new Set(props.initialFormats ?? [])
  );
  const [html, setHtml] = createSignal(props.initialHtml ?? "");
  const [text, setText] = createSignal("");
  const [internalAttachments, setInternalAttachments] = createSignal<TextEditorAttachment[]>([]);
  const [emojiOpen, setEmojiOpen] = createSignal(false);
  const [mentionOpen, setMentionOpen] = createSignal(false);
  const [recording, setRecording] = createSignal(false);

  createOutsideClick(emojiOpen, emojiTriggerEl, emojiMenuEl, () => setEmojiOpen(false));
  createOutsideClick(mentionOpen, editorEl, mentionMenuEl, () => setMentionOpen(false));

  const attachments = createMemo(() => props.attachments ?? internalAttachments());
  const mentionList = createMemo(() => props.mentions ?? DEFAULT_MENTIONS);
  const emojiList = createMemo(() => props.emojis ?? DEFAULT_EMOJIS);
  const isEmpty = createMemo(() => {
    const raw = text().trim();
    const rawHtml = html().replace(/<br\s*\/?>/gi, "").trim();
    return raw.length === 0 && rawHtml.length === 0;
  });

  // Sync controlled attachments when provided
  createEffect(
    () => props.attachments,
    (next) => {
      if (next !== undefined) {
        setInternalAttachments(next);
      }
    }
  );

  onSettled(() => {
    if (editorRef && props.initialHtml) {
      editorRef.innerHTML = props.initialHtml;
      setHtml(editorRef.innerHTML);
      setText(editorRef.textContent ?? "");
    }
  });

  const syncFromDom = () => {
    if (!editorRef) return;
    const nextHtml = editorRef.innerHTML;
    const nextText = editorRef.textContent ?? "";
    setHtml(nextHtml);
    setText(nextText);
    props.onChange?.({ html: nextHtml, text: nextText });
  };

  const toggleFormat = (format: TextEditorFormat) => {
    if (props.disabled) return;
    editorRef?.focus();

    const next = new Set(activeFormats());
    if (next.has(format)) {
      next.delete(format);
    } else {
      next.add(format);
    }
    setActiveFormats(next);

    switch (format) {
      case "bold":
        execRichCommand("bold");
        break;
      case "italic":
        execRichCommand("italic");
        break;
      case "underline":
        execRichCommand("underline");
        break;
      case "unorderedList":
        execRichCommand("insertUnorderedList");
        break;
      case "orderedList":
        execRichCommand("insertOrderedList");
        break;
      case "blockquote":
        execRichCommand("formatBlock", "blockquote");
        break;
      case "code":
        execRichCommand("formatBlock", "pre");
        break;
    }

    syncFromDom();
  };

  const handleSelectBlockStyle = (style: TextEditorBlockStyle, tag: string) => {
    setBlockStyle(style);
    editorRef?.focus();
    execRichCommand("formatBlock", tag);
    syncFromDom();
  };

  const insertHtmlAtCursor = (snippet: string) => {
    if (!editorRef || props.disabled) return;
    editorRef.focus();
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (sel && sel.rangeCount > 0 && editorRef.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement("div");
      temp.innerHTML = snippet;
      const frag = document.createDocumentFragment();
      let lastNode: ChildNode | null = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);
      if (lastNode) {
        const nextRange = document.createRange();
        nextRange.setStartAfter(lastNode);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    } else {
      editorRef.innerHTML = `${editorRef.innerHTML}${snippet}`;
    }
    syncFromDom();
  };

  const insertEmoji = (emoji: string) => {
    insertHtmlAtCursor(emoji);
    setEmojiOpen(false);
  };

  const insertMention = (mention: TextEditorMention) => {
    if (editorRef) {
      const sel = typeof window !== "undefined" ? window.getSelection() : null;
      if (sel && sel.rangeCount > 0 && editorRef.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        if (
          range.collapsed &&
          range.startContainer.nodeType === Node.TEXT_NODE &&
          range.startOffset > 0
        ) {
          const textNode = range.startContainer as Text;
          if (textNode.data[range.startOffset - 1] === "@") {
            textNode.deleteData(range.startOffset - 1, 1);
          }
        }
      }
    }
    insertHtmlAtCursor(createMentionHtml(mention.handle));
    setMentionOpen(false);
  };

  const handleInsertLink = () => {
    if (props.disabled) return;
    const url = typeof window !== "undefined" && typeof window.prompt === "function"
      ? window.prompt("Enter link URL", "https://")
      : "https://";
    if (!url) return;
    editorRef?.focus();
    execRichCommand("createLink", url);
    syncFromDom();
  };

  const handleClear = () => {
    if (props.disabled) return;
    if (editorRef) {
      editorRef.innerHTML = "";
    }
    setHtml("");
    setText("");
    setActiveFormats(new Set<TextEditorFormat>());
    if (props.attachments === undefined) {
      setInternalAttachments([]);
    }
    props.onChange?.({ html: "", text: "" });
    props.onClear?.();
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    if (props.onAttachFiles) {
      props.onAttachFiles(fileArray);
      return;
    }

    const created: TextEditorAttachment[] = fileArray.map((file) => ({
      id: `att-${createUniqueId()}-${file.name}`,
      name: file.name,
      url:
        file.type.startsWith("image/") && typeof URL.createObjectURL === "function"
          ? URL.createObjectURL(file)
          : undefined,
      status: "done",
    }));

    setInternalAttachments((prev) => [...prev, ...created]);
  };

  const removeAttachment = (id: string) => {
    if (props.onRemoveAttachment) {
      props.onRemoveAttachment(id);
      return;
    }
    setInternalAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSend = (sendMode: "now" | "schedule" | "resolve" = "now") => {
    if (props.disabled) return;
    props.onSend?.({
      html: html(),
      text: text(),
      blockStyle: blockStyle(),
      attachments: attachments(),
      sendMode,
    });
  };

  const updateMentionPosition = () => {
    if (!editorBodyRef || typeof window === "undefined") return;
    const containerRect = editorBodyRef.getBoundingClientRect();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0).cloneRange();
    if (typeof range.getBoundingClientRect !== "function") return;
    let rect = range.getBoundingClientRect();
    if (
      rect.top === 0 &&
      rect.left === 0 &&
      range.startContainer.nodeType === Node.TEXT_NODE &&
      range.startOffset > 0
    ) {
      const probe = document.createRange();
      probe.setStart(range.startContainer, range.startOffset - 1);
      probe.setEnd(range.startContainer, range.startOffset);
      rect = probe.getBoundingClientRect();
    }

    if (rect.top === 0 && rect.left === 0) return;

    const menuWidth = 224; // w-56
    const rawLeft = rect.left - containerRect.left;
    const clampedLeft = Math.max(
      12,
      Math.min(rawLeft, Math.max(12, containerRect.width - menuWidth - 12))
    );
    const top = rect.bottom - containerRect.top + 6;
    setMentionPos({ top, left: clampedLeft });
  };

  const openMentionAtCaret = () => {
    setEmojiOpen(false);
    setMentionOpen(true);
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => updateMentionPosition());
    } else {
      updateMentionPosition();
    }
  };

  const handleEditorKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (e) => {
    if (e.key === "@") {
      openMentionAtCaret();
    } else if (e.key === "Escape") {
      if (mentionOpen()) setMentionOpen(false);
      if (emojiOpen()) setEmojiOpen(false);
    }

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend("now");
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      toggleFormat("bold");
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") {
      e.preventDefault();
      toggleFormat("italic");
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "u") {
      e.preventDefault();
      toggleFormat("underline");
    }
  };

  const isFormatActive = (format: TextEditorFormat) => activeFormats().has(format);

  const toolbarBtnClass = (active: boolean) =>
    _CN(
      "inline-flex items-center justify-center h-7 w-7 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none",
      active
        ? "bg-bg-surface-2 text-text-primary shadow-xs border border-border-subtle"
        : "text-text-secondary hover:text-text-primary hover:bg-bg-surface-2/70"
    );

  return (
    <div
      role="region"
      aria-label={props["aria-label"] ?? "Rich text editor"}
      class={_CN(
        "w-full rounded-2xl border border-border bg-bg-surface text-text-primary shadow-sm transition-colors",
        props.disabled ? "opacity-60 pointer-events-none" : "",
        props.class
      )}
    >
      {/* Top Formatting Toolbar */}
      <div class="px-3 pt-3 pb-2 flex items-center justify-between gap-2">
        <div
          role="toolbar"
          aria-label="Text formatting"
          class="inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-border-subtle bg-bg-base/60 p-1"
        >
          {/* Block style dropdown ("Body 1 ⌄") */}
          <Dropdown>
            <DropdownTrigger
              type="button"
              aria-label="Text style"
              class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <span>{blockStyle()}</span>
              <LucideIcon name="ChevronDown" size={13} class="text-text-tertiary" />
            </DropdownTrigger>
            <DropdownContent placement="bottom-start" class="min-w-[140px]">
              <For each={DEFAULT_BLOCK_STYLES}>
                {(item) => (
                  <DropdownItem
                    onClick={() => handleSelectBlockStyle(item.label, item.tag)}
                    class={_CN(
                      "text-xs",
                      blockStyle() === item.label ? "font-semibold text-primary-500" : ""
                    )}
                  >
                    {item.label}
                  </DropdownItem>
                )}
              </For>
            </DropdownContent>
          </Dropdown>

          <div class="h-4 w-px bg-border-subtle mx-1" aria-hidden="true" />

          {/* Inline formatting: Bold, Italic, Underline */}
          <button
            type="button"
            aria-label="Bold"
            aria-pressed={isFormatActive("bold") ? "true" : "false"}
            onClick={() => toggleFormat("bold")}
            class={toolbarBtnClass(isFormatActive("bold"))}
          >
            <span class="font-bold text-[13px]">B</span>
          </button>
          <button
            type="button"
            aria-label="Italic"
            aria-pressed={isFormatActive("italic") ? "true" : "false"}
            onClick={() => toggleFormat("italic")}
            class={toolbarBtnClass(isFormatActive("italic"))}
          >
            <span class="italic font-serif text-[13px]">I</span>
          </button>
          <button
            type="button"
            aria-label="Underline"
            aria-pressed={isFormatActive("underline") ? "true" : "false"}
            onClick={() => toggleFormat("underline")}
            class={toolbarBtnClass(isFormatActive("underline"))}
          >
            <span class="underline text-[13px]">U</span>
          </button>

          <div class="h-4 w-px bg-border-subtle mx-1" aria-hidden="true" />

          {/* Lists */}
          <button
            type="button"
            aria-label="Bulleted list"
            aria-pressed={isFormatActive("unorderedList") ? "true" : "false"}
            onClick={() => toggleFormat("unorderedList")}
            class={toolbarBtnClass(isFormatActive("unorderedList"))}
          >
            <LucideIcon name="List" size={14} />
          </button>
          <button
            type="button"
            aria-label="Numbered list"
            aria-pressed={isFormatActive("orderedList") ? "true" : "false"}
            onClick={() => toggleFormat("orderedList")}
            class={toolbarBtnClass(isFormatActive("orderedList"))}
          >
            <LucideIcon name="ListOrdered" size={14} />
          </button>

          <div class="h-4 w-px bg-border-subtle mx-1" aria-hidden="true" />

          {/* Quote, Code, Link */}
          <button
            type="button"
            aria-label="Blockquote"
            aria-pressed={isFormatActive("blockquote") ? "true" : "false"}
            onClick={() => toggleFormat("blockquote")}
            class={toolbarBtnClass(isFormatActive("blockquote"))}
          >
            <LucideIcon name="Quote" size={13} />
          </button>
          <button
            type="button"
            aria-label="Code block"
            aria-pressed={isFormatActive("code") ? "true" : "false"}
            onClick={() => toggleFormat("code")}
            class={toolbarBtnClass(isFormatActive("code"))}
          >
            <LucideIcon name="Code" size={14} />
          </button>
          <button
            type="button"
            aria-label="Insert link"
            onClick={handleInsertLink}
            class={toolbarBtnClass(false)}
          >
            <LucideIcon name="SquareArrowOutUpRight" size={13} />
          </button>
        </div>

        {/* Delete / Clear button */}
        <button
          type="button"
          aria-label="Clear editor"
          onClick={handleClear}
          class="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/15 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <LucideIcon name="Trash2" size={15} />
        </button>
      </div>

      {/* Editable Content Surface */}
      <div
        ref={(el) => {
          editorBodyRef = el;
        }}
        class="relative px-4 pt-2 pb-3"
      >
        <div class="flex items-start gap-2.5 min-h-[54px]">
          {/* Leading Emoji Picker Trigger */}
          <div class="relative z-50 pt-0.5 shrink-0">
            <button
              ref={(el) => setEmojiTriggerEl(el)}
              type="button"
              aria-label="Insert emoji"
              aria-expanded={emojiOpen() ? "true" : "false"}
              onClick={() => {
                setMentionOpen(false);
                setEmojiOpen((prev) => !prev);
              }}
              class="inline-flex items-center justify-center h-6 w-6 rounded-full text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <LucideIcon name="Smile" size={17} />
            </button>

            <Show when={emojiOpen()}>
              <div
                ref={(el) => setEmojiMenuEl(el)}
                role="menu"
                aria-label="Emoji picker"
                class="absolute left-0 top-8 z-50 flex items-center gap-1 rounded-xl border border-border bg-bg-surface-2 p-1.5 shadow-lg"
              >
                <For each={emojiList()}>
                  {(emoji) => (
                    <button
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      class="h-7 w-7 rounded-lg hover:bg-bg-surface-3 flex items-center justify-center text-sm cursor-pointer transition-colors"
                    >
                      {emoji}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

          {/* ContentEditable area + placeholder */}
          <div class="relative flex-1 min-w-0">
            <Show when={isEmpty()}>
              <span
                aria-hidden="true"
                class="pointer-events-none absolute left-0 top-0 text-sm text-text-tertiary select-none"
              >
                {props.placeholder ?? "Write a message..."}
              </span>
            </Show>

            <div
              id={editorId}
              ref={(el) => {
                editorRef = el;
                setEditorEl(el);
              }}
              role="textbox"
              aria-multiline="true"
              aria-label={props["aria-label"] ?? "Message content"}
              contentEditable={!props.disabled}
              onInput={syncFromDom}
              onKeyDown={handleEditorKeyDown}
              style={{ outline: "none" }}
              class={[
                "w-full min-h-[44px] border-0 bg-transparent text-sm leading-relaxed text-text-primary outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 break-words",
                {
                  "font-semibold text-lg": blockStyle() === "Heading 1",
                  "font-semibold text-base": blockStyle() === "Heading 2",
                  "font-medium text-sm": blockStyle() === "Heading 3",
                  "font-mono text-xs bg-bg-base/70 rounded-lg p-2": blockStyle() === "Code",
                  "border-l-2 border-primary-500 pl-3 italic text-text-secondary":
                    blockStyle() === "Quote",
                },
              ]}
            />
          </div>
        </div>

        {/* Mention Autocomplete Popover */}
        <Show when={mentionOpen()}>
          <div
            ref={(el) => setMentionMenuEl(el)}
            role="listbox"
            aria-label="Mention suggestions"
            style={{
              top: `${mentionPos().top}px`,
              left: `${mentionPos().left}px`,
            }}
            class="absolute z-50 w-56 rounded-xl border border-border bg-bg-surface-2 p-1 shadow-lg"
          >
            <div class="px-2 py-1 text-[11px] font-medium text-text-tertiary">
              Mention someone
            </div>
            <For each={mentionList()}>
              {(member) => (
                <button
                  type="button"
                  role="option"
                  onClick={() => insertMention(member)}
                  class="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs text-text-primary hover:bg-bg-surface-3 transition-colors cursor-pointer text-left"
                >
                  <span class="font-medium truncate">{member.label}</span>
                  <span class="text-text-tertiary font-mono text-[11px]">@{member.handle}</span>
                </button>
              )}
            </For>
          </div>
        </Show>

        {/* Attachment Thumbnails Row */}
        <Show when={attachments().length > 0}>
          <div
            role="list"
            aria-label="Attachments"
            class="mt-3 flex flex-wrap items-center gap-2.5"
          >
            <For each={attachments()}>
              {(item) => (
                <div
                  role="listitem"
                  class="relative group h-12 w-12 rounded-xl border border-border bg-bg-surface-2 overflow-visible shrink-0"
                >
                  <div class="h-full w-full rounded-xl overflow-hidden flex items-center justify-center bg-bg-base">
                    <Show
                      when={item.url}
                      fallback={
                        <div class="flex flex-col items-center justify-center px-1 text-center">
                          <LucideIcon name="Code" size={14} class="text-text-tertiary" />
                          <span class="text-[9px] text-text-tertiary truncate max-w-[40px] mt-0.5">
                            {item.name}
                          </span>
                        </div>
                      }
                    >
                      {(url) => (
                        <img
                          src={url()}
                          alt={item.name}
                          class="h-full w-full object-cover"
                        />
                      )}
                    </Show>
                  </div>

                  {/* Top-left upload status badge (matches screenshot) */}
                  <Show when={item.status === "uploading"}>
                    <span
                      aria-label="Uploading"
                      class="absolute -top-1.5 -left-1.5 h-4 w-4 rounded-full bg-bg-surface border border-border flex items-center justify-center shadow-xs"
                    >
                      <span class="h-2.5 w-2.5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                    </span>
                  </Show>
                  <Show when={item.status === "done"}>
                    <span
                      aria-label="Uploaded"
                      class="absolute -top-1.5 -left-1.5 h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs"
                    >
                      <LucideIcon name="Check" size={10} strokeWidth={3} />
                    </span>
                  </Show>
                  <Show when={item.status === "error"}>
                    <span
                      aria-label="Upload failed"
                      class="absolute -top-1.5 -left-1.5 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs"
                    >
                      !
                    </span>
                  </Show>

                  {/* Hover remove button */}
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeAttachment(item.id)}
                    class="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-bg-surface-3 text-text-primary border border-border opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity flex items-center justify-center cursor-pointer shadow-xs"
                  >
                    <LucideIcon name="X" size={10} />
                  </button>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>

      {/* Hidden file input for '+' button */}
      <input
        ref={(el) => {
          fileInputRef = el;
        }}
        type="file"
        multiple
        class="hidden"
        aria-hidden="true"
        onChange={(e) => {
          handleFilesSelected(e.currentTarget.files);
          e.currentTarget.value = "";
        }}
      />

      {/* Bottom Action Bar */}
      <div class="px-3 py-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
        <div class="flex items-center gap-1">
          <button
            type="button"
            aria-label="Add attachment"
            onClick={() => fileInputRef?.click()}
            class="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-bg-surface-2 hover:bg-bg-surface-3 text-text-primary transition-colors cursor-pointer"
          >
            <LucideIcon name="Plus" size={16} />
          </button>

          <button
            type="button"
            aria-label={recording() ? "Stop voice recording" : "Voice input"}
            aria-pressed={recording() ? "true" : "false"}
            onClick={() => {
              const next = !recording();
              setRecording(next);
              props.onVoiceClick?.(next);
            }}
            class={[
              "inline-flex items-center justify-center h-8 w-8 rounded-lg transition-colors cursor-pointer",
              recording()
                ? "bg-red-500/12 text-red-500"
                : "text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2",
            ]}
          >
            <LucideIcon name="Mic" size={16} />
          </button>

          <button
            type="button"
            aria-label="Add video"
            onClick={() => props.onVideoClick?.()}
            class="inline-flex items-center justify-center h-8 w-8 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            <LucideIcon name="Video" size={16} />
          </button>

          <button
            type="button"
            aria-label="AI assist"
            onClick={() => props.onAiAssist?.(text())}
            class="inline-flex items-center justify-center h-8 w-8 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            <LucideIcon name="Sparkles" size={16} />
          </button>

          <Dropdown>
            <DropdownTrigger
              type="button"
              aria-label="More actions"
              class="inline-flex items-center justify-center h-8 w-8 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <LucideIcon name="Ellipsis" size={16} />
            </DropdownTrigger>
            <DropdownContent placement="top-start" class="min-w-[160px]">
              <DropdownItem
                onClick={openMentionAtCaret}
                class="text-xs"
              >
                Insert @mention
              </DropdownItem>
              <DropdownItem
                onClick={() => fileInputRef?.click()}
                class="text-xs"
              >
                Attach files
              </DropdownItem>
              <DropdownItem
                onClick={handleClear}
                class="text-xs text-red-500"
              >
                Clear message
              </DropdownItem>
            </DropdownContent>
          </Dropdown>
        </div>

        {/* Split Send Button */}
        <div class="inline-flex items-center rounded-lg border border-transparent hover:border-border-subtle transition-colors">
          <button
            type="button"
            aria-label="Send message"
            onClick={() => handleSend("now")}
            class="inline-flex items-center justify-center h-8 px-2.5 rounded-l-lg text-text-tertiary hover:text-primary-500 hover:bg-bg-surface-2 transition-colors cursor-pointer"
          >
            <LucideIcon name="SendHorizontal" size={16} />
          </button>
          <span class="h-4 w-px bg-border-subtle" aria-hidden="true" />
          <Dropdown>
            <DropdownTrigger
              type="button"
              aria-label="Send options"
              class="inline-flex items-center justify-center h-8 px-1.5 rounded-r-lg text-text-tertiary hover:text-text-primary hover:bg-bg-surface-2 transition-colors cursor-pointer"
            >
              <LucideIcon name="ChevronDown" size={14} />
            </DropdownTrigger>
            <DropdownContent placement="top-end" class="min-w-[170px]">
              <DropdownItem onClick={() => handleSend("now")} class="text-xs">
                Send now
              </DropdownItem>
              <DropdownItem onClick={() => handleSend("resolve")} class="text-xs">
                Send &amp; mark resolved
              </DropdownItem>
              <DropdownItem onClick={() => handleSend("schedule")} class="text-xs">
                Schedule send
              </DropdownItem>
            </DropdownContent>
          </Dropdown>
        </div>
      </div>
    </div>
  );
}

export default TextEditor;
