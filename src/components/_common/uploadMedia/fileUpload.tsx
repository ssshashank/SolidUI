import { createEffect, createMemo, createSignal, createUniqueId, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";
import { LucideIcon } from "../../_icons/lucide";

export interface FileUploadItem {
  id: string;
  name: string;
  /** Optional override for the file extension badge (e.g. "PDF", "ZIP"). */
  badge?: string;
  /** Total size in bytes. */
  sizeBytes: number;
  /** Uploaded bytes when status is "uploading". */
  uploadedBytes?: number;
  /** Upload progress percentage (0-100). */
  progress?: number;
  status: "uploading" | "done" | "error";
}

export interface FileUploadProps {
  /** Optional heading above the dropzone card. */
  title?: string;
  /** Optional subtitle below the heading. */
  subtitle?: string;
  /** Helper text inside the dropzone (defaults to "Max file size up to 1 GB"). */
  maxSizeLabel?: string;
  /** Accepted file types (HTML input accept attribute). */
  accept?: string;
  /** Allow selecting multiple files (defaults to true). */
  multiple?: boolean;
  /** Controlled or initial files list. */
  files?: FileUploadItem[];
  /** Disable interactions. */
  disabled?: boolean;
  /** Called when new files are dropped or browsed. */
  onFilesAdded?: (files: File[]) => void;
  /** Called when removing a completed file. */
  onRemoveFile?: (id: string) => void;
  /** Called when cancelling an in-progress upload. */
  onCancelFile?: (id: string) => void;
  /** Optional class override on the outer container. */
  class?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  const rounded = value >= 10 || unitIdx === 0 ? Math.round(value) : Number(value.toFixed(1));
  return `${rounded} ${units[unitIdx]}`;
}

function getFileBadge(item: FileUploadItem): string {
  if (item.badge) return item.badge.toUpperCase();
  const parts = item.name.split(".");
  if (parts.length > 1) {
    return parts[parts.length - 1].slice(0, 4).toUpperCase();
  }
  return "FILE";
}

export function FileUpload(props: FileUploadProps): JSX.Element {
  let inputRef: HTMLInputElement | undefined;
  const [dragging, setDragging] = createSignal(false);
  const [internalFiles, setInternalFiles] = createSignal<FileUploadItem[]>([]);

  const files = createMemo(() => props.files ?? internalFiles());
  const isMultiple = () => props.multiple ?? true;

  createEffect(
    () => props.files,
    (next) => {
      if (next !== undefined) {
        setInternalFiles(next);
      }
    }
  );

  const handleIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || props.disabled) return;
    const incoming = Array.from(fileList);
    if (props.onFilesAdded) {
      props.onFilesAdded(incoming);
      return;
    }

    const mapped: FileUploadItem[] = incoming.map((file) => ({
      id: `file-${createUniqueId()}-${file.name}`,
      name: file.name,
      sizeBytes: file.size || 1024 * 1024,
      status: "done",
    }));

    setInternalFiles((prev) => (isMultiple() ? [...prev, ...mapped] : mapped));
  };

  const handleRemove = (item: FileUploadItem) => {
    if (item.status === "uploading") {
      if (props.onCancelFile) {
        props.onCancelFile(item.id);
        return;
      }
    } else if (props.onRemoveFile) {
      props.onRemoveFile(item.id);
      return;
    }
    setInternalFiles((prev) => prev.filter((f) => f.id !== item.id));
  };

  const getProgressPercent = (item: FileUploadItem): number => {
    if (typeof item.progress === "number") {
      return Math.min(100, Math.max(0, item.progress));
    }
    if (item.uploadedBytes !== undefined && item.sizeBytes > 0) {
      return Math.min(100, Math.max(0, Math.round((item.uploadedBytes / item.sizeBytes) * 100)));
    }
    return 50;
  };

  return (
    <div class={_CN("w-full max-w-md", props.class)}>
      <Show when={props.title || props.subtitle}>
        <div class="mb-4 text-center">
          <Show when={props.title}>
            <h3 class="text-xl font-semibold tracking-tight text-text-primary">
              {props.title}
            </h3>
          </Show>
          <Show when={props.subtitle}>
            <p class="mt-1 text-xs text-text-secondary">{props.subtitle}</p>
          </Show>
        </div>
      </Show>

      <div class="rounded-2xl border border-border bg-bg-surface p-5 shadow-sm">
        {/* Dropzone */}
        <div
          role="button"
          tabIndex={props.disabled ? -1 : 0}
          aria-label="Drop your files here or browse"
          onClick={() => !props.disabled && inputRef?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !props.disabled) {
              e.preventDefault();
              inputRef?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!props.disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleIncomingFiles(e.dataTransfer?.files ?? null);
          }}
          class={[
            "rounded-xl border border-dashed px-6 py-9 text-center transition-colors cursor-pointer select-none",
            dragging()
              ? "border-primary-500 bg-primary-500/8"
              : "border-border-subtle bg-bg-base/70 hover:bg-bg-base",
            props.disabled ? "opacity-50 pointer-events-none" : "",
          ]}
        >
          <div class="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border-subtle bg-bg-surface text-text-primary shadow-xs">
            <LucideIcon name="CloudUpload" size={20} />
          </div>

          <p class="text-sm font-medium text-text-primary">
            Drop your files here or{" "}
            <span class="underline decoration-border underline-offset-2">browse</span>
          </p>
          <p class="mt-1 text-xs text-text-tertiary">
            {props.maxSizeLabel ?? "Max file size up to 1 GB"}
          </p>
        </div>

        <input
          ref={(el) => {
            inputRef = el;
          }}
          type="file"
          accept={props.accept}
          multiple={isMultiple()}
          disabled={props.disabled}
          class="hidden"
          aria-hidden="true"
          onChange={(e) => {
            handleIncomingFiles(e.currentTarget.files);
            e.currentTarget.value = "";
          }}
        />

        {/* File List */}
        <Show when={files().length > 0}>
          <div role="list" aria-label="Uploaded files" class="mt-4 space-y-2.5">
            <For each={files()}>
              {(item) => {
                const isUploading = () => item.status === "uploading";
                const progress = () => getProgressPercent(item);

                return (
                  <div
                    role="listitem"
                    class="rounded-xl border border-border bg-bg-surface p-3 transition-colors"
                  >
                    <div class="flex items-center gap-3">
                      {/* File type badge */}
                      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-base text-[11px] font-semibold text-text-secondary">
                        {getFileBadge(item)}
                      </div>

                      {/* Name & size */}
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium text-text-primary">
                          {item.name}
                        </p>
                        <p class="mt-0.5 text-xs text-text-tertiary tabular-nums">
                          <Show
                            when={isUploading() && item.uploadedBytes !== undefined}
                            fallback={formatFileSize(item.sizeBytes)}
                          >
                            {formatFileSize(item.uploadedBytes!)} of {formatFileSize(item.sizeBytes)}
                          </Show>
                        </p>
                      </div>

                      {/* Delete or Cancel */}
                      <button
                        type="button"
                        aria-label={
                          isUploading()
                            ? `Cancel upload ${item.name}`
                            : `Remove ${item.name}`
                        }
                        onClick={() => handleRemove(item)}
                        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-surface-2 hover:text-text-primary transition-colors cursor-pointer"
                      >
                        <LucideIcon name={isUploading() ? "X" : "Trash2"} size={15} />
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <Show when={isUploading()}>
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progress()}
                        aria-label={`Upload progress for ${item.name}`}
                        class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-surface-2"
                      >
                        <div
                          class="h-full rounded-full bg-text-primary transition-all duration-300"
                          style={{ width: `${progress()}%` }}
                        />
                      </div>
                    </Show>
                  </div>
                );
              }}
            </For>
          </div>
        </Show>
      </div>
    </div>
  );
}

export default FileUpload;
