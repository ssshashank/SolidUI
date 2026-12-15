import { Accessor, createSignal, For, omit, ParentComponent, Setter } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveParagraphProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { FIELD_ERROR_CLASS } from "../../../utils/formErrors";
import Container from "../container";
import { Label } from "../label";
import { Text } from "../text";
import { MediaRecord, UploadMediaContext, useUploadMedia } from "./context";
import { FileUpload, type FileUploadItem, type FileUploadProps } from "./fileUpload";

type UploadMediaRootProps = {
  children?: JSX.Element;
  isMultiple?: boolean;
  onRecordsChange?: (records: MediaRecord[]) => void;
  records?: Accessor<MediaRecord[]>;
  setRecords?: Setter<MediaRecord[]>;
};

const UploadMediaRoot: ParentComponent<UploadMediaRootProps> = (props) => {
  const [internalRecords, setInternalRecords] = createSignal<MediaRecord[]>([]);
  const isMultiple = () => Boolean(props.isMultiple);

  const isControlled = () => props.records !== undefined && props.setRecords !== undefined;
  const getRecords = () => (isControlled() ? props.records!() : internalRecords());

  const replaceRecords = (next: MediaRecord[]) => {
    const prev = getRecords();
    const removed = prev.filter((p) => !next.some((n) => n.url === p.url));
    for (const r of removed) {
      if (r.url.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(r.url);
        } catch {
          // Ignore URL revocation errors.
        }
      }
    }
    if (isControlled()) {
      props.setRecords!(next);
    } else {
      setInternalRecords(next);
    }
    props.onRecordsChange?.(next);
  };

  const assignRecords: Setter<MediaRecord[]> = (value) => {
    const prev = getRecords();
    const next = typeof value === "function" ? (value as (p: MediaRecord[]) => MediaRecord[])(prev) : value;
    replaceRecords(next);
    return next;
  };

  const records: Accessor<MediaRecord[]> = () => getRecords();

  const toggleRecords = (url: string) => {
    replaceRecords(getRecords().filter((r) => r.url !== url));
  };

  const handleFileChange = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return;

    const newRecords: MediaRecord[] = files.map((f) => ({
      url: URL.createObjectURL(f),
      type: f.type,
      name: f.name,
    }));

    const updated = isMultiple() ? [...getRecords(), ...newRecords] : newRecords;
    replaceRecords(updated);
    input.value = "";
  };

  return (
    <UploadMediaContext
      value={{
        records,
        setRecords: assignRecords,
        toggleRecords,
        isMultiple,
        handleFileChange,
      }}
    >
      {props.children}
    </UploadMediaContext>
  );
};

interface UploadMediaBaseErrorProps extends PrimitiveParagraphProps, As {
  children?: JSX.Element;
  ref?: (el: HTMLElement) => void;
  style?: string;
}
type UploadMediaErrorProps = PolymorphicComponent<UploadMediaBaseErrorProps, "p">;

const UploadMediaError = (props: UploadMediaErrorProps) => {
  const rest = omit(props, "children", "as", "style", "ref", "class");
  return (
    <Dynamic
      ref={props.ref}
      component={props.as || "p"}
      class={_CN(FIELD_ERROR_CLASS, props.style, props.class)}
      data-form-error=""
      {...rest}
    >
      {props.children}
    </Dynamic>
  );
};

type UploadInputProps = JSX.InputHTMLAttributes<HTMLInputElement>;

const UploadMediaInput = (props: UploadInputProps) => {
  const { handleFileChange, isMultiple, records } = useUploadMedia();
  const rest = omit(props, "onChange", "disabled", "type");

  const isDisabled = () => !isMultiple() && records().length >= 1;

  return (
    <input
      {...rest}
      type="file"
      disabled={isDisabled()}
      hidden
      onChange={(e) => {
        handleFileChange?.(e);
        if (typeof props.onChange === "function") props.onChange(e);
      }}
    />
  );
};

type UploadMediaPreviewType = {
  style?: string;
  class?: string;
};

const UploadMediaPreview = (props: UploadMediaPreviewType) => {
  const { records, toggleRecords } = useUploadMedia();

  return (
    <div class="mt-2 flex flex-wrap gap-2">
      <For each={records()}>
        {(r) => (
          <div
            class={_CN(
              "relative flex items-center gap-2 rounded-md border border-border bg-bg-surface-2 p-1.5 pr-7",
              props.style,
              props.class
            )}
          >
            <img src={r.url} alt={r.name} class="h-9 w-9 rounded object-cover" />
            <span class="max-w-[140px] truncate text-xs text-text-primary">{r.name}</span>
            <button
              type="button"
              aria-label={`Remove ${r.name}`}
              onClick={() => toggleRecords(r.url)}
              class="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded border border-danger-subtle-border bg-danger-subtle-bg text-xs text-danger-subtle-text hover:brightness-110 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </For>
    </div>
  );
};

const UploadMedia = {
  Root: UploadMediaRoot,
  Group: Container,
  Input: UploadMediaInput,
  Container,
  Label,
  Icon: Container,
  Error: UploadMediaError,
  Text,
  Preview: UploadMediaPreview,
  FileUpload,
};

export { UploadMedia, FileUpload };
export type { UploadMediaRootProps, FileUploadItem, FileUploadProps };
