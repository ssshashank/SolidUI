import * as v from "valibot";
import { createSignal, Show, snapshot } from "solid-js";
import { createStore } from "solid-js";
import type { JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";
import { Input } from "../inputField";

export { v };

export type FormSchema = v.GenericSchema<Record<string, unknown>, Record<string, unknown>> | v.GenericSchemaAsync<Record<string, unknown>, Record<string, unknown>>;
export type PathKey = string | number;
export type RequiredPath = readonly [PathKey, ...PathKey[]];
export type ValidationMode = "submit" | "blur" | "input";

export interface FormConfig<TSchema extends FormSchema> {
  schema: TSchema;
  initialInput: v.InferInput<TSchema> | Record<string, unknown>;
  validateOn?: ValidationMode;
}

export interface FormStore<TSchema extends FormSchema = FormSchema> {
  readonly schema: TSchema;
  readonly initialInput: Record<string, unknown>;
  readonly validateOn: ValidationMode;
  readonly values: Record<string, unknown>;
  readonly setValues: (updater: (draft: Record<string, unknown>) => void) => void;
  readonly errors: () => Record<string, [string, ...string[]]>;
  readonly setErrorsMap: (next: Record<string, [string, ...string[]]>) => void;
  readonly touched: () => Record<string, boolean>;
  readonly setTouchedMap: (next: Record<string, boolean>) => void;
  readonly dirty: () => Record<string, boolean>;
  readonly setDirtyMap: (next: Record<string, boolean>) => void;
  readonly isSubmitting: () => boolean;
  readonly setIsSubmitting: (next: boolean) => void;
  readonly isSubmitted: () => boolean;
  readonly setIsSubmitted: (next: boolean) => void;
}

function clonePlain<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => clonePlain(item)) as unknown as T;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(value as Record<string, unknown>)) {
      out[k] = clonePlain(val);
    }
    return out as T;
  }
  return value;
}

function pathToKey(path: readonly PathKey[]): string {
  return path.map(String).join(".");
}

function getAtPath(obj: unknown, path: readonly PathKey[]): unknown {
  let curr = obj;
  for (const key of path) {
    if (curr == null || typeof curr !== "object") return undefined;
    curr = (curr as Record<string | number, unknown>)[key];
  }
  return curr;
}

function setAtPath(draft: Record<string, unknown>, path: readonly PathKey[], value: unknown): void {
  if (path.length === 0) return;
  let curr: Record<string | number, unknown> = draft;
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i];
    if (curr[seg] == null || typeof curr[seg] !== "object") {
      curr[seg] = typeof path[i + 1] === "number" ? [] : {};
    }
    curr = curr[seg] as Record<string | number, unknown>;
  }
  curr[path[path.length - 1]] = value;
}

/**
 * Creates a Solid 2.0 reactive Formisch-style form store backed by a Valibot schema.
 */
export function createForm<TSchema extends FormSchema>(
  config: FormConfig<TSchema>
): FormStore<TSchema> {
  const initialCopy = clonePlain(config.initialInput as Record<string, unknown>);
  const [values, setValues] = createStore<Record<string, unknown>>(clonePlain(initialCopy));
  const [errors, setErrorsMap] = createSignal<Record<string, [string, ...string[]]>>({});
  const [touched, setTouchedMap] = createSignal<Record<string, boolean>>({});
  const [dirty, setDirtyMap] = createSignal<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [isSubmitted, setIsSubmitted] = createSignal(false);

  return {
    schema: config.schema,
    initialInput: initialCopy,
    validateOn: config.validateOn ?? "input",
    values,
    setValues: (updater) => setValues(updater),
    errors,
    setErrorsMap,
    touched,
    setTouchedMap,
    dirty,
    setDirtyMap,
    isSubmitting,
    setIsSubmitting,
    isSubmitted,
    setIsSubmitted,
  };
}

/**
 * Validates all fields in the form against its Valibot schema and updates field errors.
 */
export async function validate<TSchema extends FormSchema>(
  form: FormStore<TSchema>
): Promise<{ success: boolean; output?: v.InferOutput<TSchema> }> {
  const current = snapshot(form.values);
  const res = await v.safeParseAsync(form.schema, current);
  if (res.success) {
    form.setErrorsMap({});
    return { success: true, output: res.output };
  }

  const nextErrors: Record<string, [string, ...string[]]> = {};
  for (const issue of res.issues) {
    const key =
      issue.path && issue.path.length > 0
        ? issue.path.map((p) => String(p.key)).join(".")
        : "_form";
    if (!nextErrors[key]) {
      nextErrors[key] = [issue.message];
    } else {
      nextErrors[key].push(issue.message);
    }
  }
  form.setErrorsMap(nextErrors);
  return { success: false };
}

/**
 * Updates a nested field value, marks it dirty, and re-validates if touched/submitted.
 */
export function setInput<TSchema extends FormSchema>(
  form: FormStore<TSchema>,
  config: { path: RequiredPath; input: unknown }
): void {
  const key = pathToKey(config.path);
  form.setValues((draft) => {
    setAtPath(draft, config.path, config.input);
  });
  form.setDirtyMap({ ...form.dirty(), [key]: true });

  if (form.validateOn === "input" || form.touched()[key] || form.isSubmitted()) {
    void validate(form);
  }
}

export function getInput<TSchema extends FormSchema>(
  form: FormStore<TSchema>,
  config: { path: RequiredPath }
): unknown {
  return getAtPath(form.values, config.path);
}

export function getErrors<TSchema extends FormSchema>(
  form: FormStore<TSchema>,
  config?: { path?: RequiredPath }
): [string, ...string[]] | null {
  if (config?.path) {
    return form.errors()[pathToKey(config.path)] ?? null;
  }
  const all = Object.values(form.errors()).flat();
  return all.length > 0 ? (all as [string, ...string[]]) : null;
}

export function reset<TSchema extends FormSchema>(form: FormStore<TSchema>): void {
  const initialCopy = clonePlain(form.initialInput);
  form.setValues((draft) => {
    for (const k of Object.keys(draft)) {
      delete draft[k];
    }
    for (const [k, val] of Object.entries(initialCopy)) {
      draft[k] = val;
    }
  });
  form.setErrorsMap({});
  form.setTouchedMap({});
  form.setDirtyMap({});
  form.setIsSubmitted(false);
}

export interface FormProps<TSchema extends FormSchema> {
  of: FormStore<TSchema>;
  onSubmit: (output: v.InferOutput<TSchema>, event: SubmitEvent) => void | Promise<void>;
  class?: string;
  children: JSX.Element;
}

export function Form<TSchema extends FormSchema>(props: FormProps<TSchema>) {
  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    props.of.setIsSubmitted(true);
    props.of.setIsSubmitting(true);
    try {
      const result = await validate(props.of);
      if (result.success && result.output !== undefined) {
        await props.onSubmit(result.output, e);
      }
    } finally {
      props.of.setIsSubmitting(false);
    }
  };

  return (
    <form novalidate onSubmit={handleSubmit} class={props.class}>
      {props.children}
    </form>
  );
}

export type ValidatedFormProps<TSchema extends FormSchema> = FormProps<TSchema>;

/**
 * Formisch-style <Form> wrapper with solidUI vertical spacing.
 */
export function ValidatedForm<TSchema extends FormSchema>(props: ValidatedFormProps<TSchema>) {
  return (
    <Form
      of={props.of}
      onSubmit={props.onSubmit}
      class={_CN("flex flex-col gap-4", props.class)}
    >
      {props.children}
    </Form>
  );
}

export interface FieldRenderStore {
  readonly input: unknown;
  readonly errors: [string, ...string[]] | null;
  readonly isTouched: boolean;
  readonly isDirty: boolean;
  readonly props: {
    name: string;
    onInput: (e: InputEvent & { currentTarget: HTMLInputElement }) => void;
    onBlur: () => void;
  };
}

export interface FieldProps<TSchema extends FormSchema> {
  of: FormStore<TSchema>;
  path: RequiredPath;
  children: (field: FieldRenderStore) => JSX.Element;
}

/**
 * Headless reactive <Field> connecting a form path to native inputs or custom controls.
 */
export function Field<TSchema extends FormSchema>(props: FieldProps<TSchema>) {
  const key = () => pathToKey(props.path);

  const store: FieldRenderStore = {
    get input() {
      return getAtPath(props.of.values, props.path);
    },
    get errors() {
      return props.of.errors()[key()] ?? null;
    },
    get isTouched() {
      return Boolean(props.of.touched()[key()]);
    },
    get isDirty() {
      return Boolean(props.of.dirty()[key()]);
    },
    props: {
      get name() {
        return key();
      },
      onInput: (e) => {
        setInput(props.of, { path: props.path, input: e.currentTarget.value });
      },
      onBlur: () => {
        const k = key();
        props.of.setTouchedMap({ ...props.of.touched(), [k]: true });
        if (props.of.validateOn === "blur" || props.of.validateOn === "input" || props.of.isSubmitted()) {
          void validate(props.of);
        }
      },
    },
  };

  return <>{props.children(store)}</>;
}

export interface ValidatedFieldProps<TSchema extends FormSchema> {
  of: FormStore<TSchema>;
  path: RequiredPath;
  label?: string;
  description?: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  class?: string;
  inputClass?: string;
}

/**
 * Validated text/input field wired to solidUI Input primitives.
 */
export function ValidatedField<TSchema extends FormSchema>(props: ValidatedFieldProps<TSchema>) {
  return (
    <Field of={props.of} path={props.path}>
      {(field) => {
        const firstError = () => field.errors?.[0] ?? "";
        const hasError = () => firstError().length > 0;
        const pathKey = () => pathToKey(props.path);

        return (
          <Input.Container class={_CN("flex flex-col gap-1.5", props.class)}>
            <Show when={props.label}>
              <Input.Label for={pathKey()}>
                {props.label}
                <Show when={props.required}>
                  <span class="ml-0.5 text-danger-subtle-text">*</span>
                </Show>
              </Input.Label>
            </Show>

            <Input.Field
              id={pathKey()}
              name={field.props.name}
              onInput={field.props.onInput}
              onBlur={field.props.onBlur}
              type={props.type ?? "text"}
              value={(field.input as string | number | undefined) ?? ""}
              placeholder={props.placeholder}
              disabled={props.disabled}
              aria-invalid={hasError() ? "true" : "false"}
              class={_CN(
                hasError() && "border-danger-500 focus:border-danger-500",
                props.inputClass
              )}
            />

            <Show when={props.description && !hasError()}>
              <p class="text-[11px] text-text-tertiary">{props.description}</p>
            </Show>

            <Show when={hasError()}>
              <Input.Error>{firstError()}</Input.Error>
            </Show>
          </Input.Container>
        );
      }}
    </Field>
  );
}

export interface CustomFieldRenderApi<TValue> {
  value: () => TValue;
  setValue: (next: TValue) => void;
  errors: () => [string, ...string[]] | null;
  firstError: () => string;
  hasError: () => boolean;
  isTouched: () => boolean;
  isDirty: () => boolean;
}

export interface ValidatedCustomFieldProps<
  TSchema extends FormSchema,
  TValue = unknown,
> {
  of: FormStore<TSchema>;
  path: RequiredPath;
  label?: string;
  description?: string;
  required?: boolean;
  class?: string;
  children: (api: CustomFieldRenderApi<TValue>) => JSX.Element;
}

/**
 * Validation wrapper for custom controlled components
 * (MultiSelect, Select, DatePicker, Switch, Checkbox, UploadMedia, etc.).
 */
export function ValidatedCustomField<
  TSchema extends FormSchema,
  TValue = unknown,
>(props: ValidatedCustomFieldProps<TSchema, TValue>) {
  return (
    <Field of={props.of} path={props.path}>
      {(field) => {
        const firstError = () => field.errors?.[0] ?? "";
        const hasError = () => firstError().length > 0;
        const key = () => pathToKey(props.path);

        const api: CustomFieldRenderApi<TValue> = {
          value: () => field.input as TValue,
          setValue: (next: TValue) => {
            props.of.setTouchedMap({ ...props.of.touched(), [key()]: true });
            setInput(props.of, {
              path: props.path,
              input: next,
            });
          },
          errors: () => field.errors,
          firstError,
          hasError,
          isTouched: () => field.isTouched,
          isDirty: () => field.isDirty,
        };

        return (
          <div class={_CN("flex flex-col gap-1.5", props.class)}>
            <Show when={props.label}>
              <span class="text-xs font-medium text-text-secondary">
                {props.label}
                <Show when={props.required}>
                  <span class="ml-0.5 text-danger-subtle-text">*</span>
                </Show>
              </span>
            </Show>

            {props.children(api)}

            <Show when={props.description && !hasError()}>
              <p class="text-[11px] text-text-tertiary">{props.description}</p>
            </Show>

            <Show when={hasError()}>
              <Input.Error>{firstError()}</Input.Error>
            </Show>
          </div>
        );
      }}
    </Field>
  );
}
