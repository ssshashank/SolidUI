import { For, Show, createSignal, createUniqueId } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { MultiSelect } from "../components/_common/multiSelect";
import { TimePicker } from "../components/_common/timePicker";
import { DatePicker } from "../components/_common/datePicker";
import { Input } from "../components/_common/inputField";
import { dateError, fieldError, type Check } from "./validate";
import { Select, SelectContent, SelectItem, SelectPlaceholder, SelectTrigger } from "../components/_common/select";
import SwitchControl from "../components/_common/switch";
import { str, pad, parseDate, formatDate, type Ctx } from "./components-shared";

const splitList = (v: unknown) => str(v).split(",").map((s) => s.trim()).filter(Boolean);
const toTime = (v: unknown) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(str(v));
  return m ? { hours: Number(m[1]), minutes: Number(m[2]) } : null;
};
const fromTime = (t: { hours: number; minutes: number } | null) => (t ? `${pad(t.hours)}:${pad(t.minutes)}` : "");

/** A field with no `value` in the document (just put on a page, not joined to a state) keeps what was chosen itself; one with a value shows that. */
const held = (c: Ctx) => {
  const [own, setOwn] = createSignal("");
  return { value: () => (c.p("value") === undefined ? own() : c.p("value")), keep: (v: string) => void setOwn(v) };
};

/** The form fields. */
export const FORMS: Record<string, (c: Ctx) => JSX.Element> = {
  // The field checks its own rules (required, length, range, pattern, and the type: email, url, tel, number) and tells the document the result:
  // change and blur carry {value, valid}. The error shows after the person leaves the field, or at once when the document sets `error`.
  Input: (c) => {
    const [touched, setTouched] = createSignal(false);
    const rules = () => ({
      type: c.p("inputType") ?? "text",
      required: c.p("required") === true,
      minLength: typeof c.p("minLength") === "number" ? c.p("minLength") : undefined,
      maxLength: typeof c.p("maxLength") === "number" ? c.p("maxLength") : undefined,
      min: typeof c.p("min") === "number" ? c.p("min") : undefined,
      max: typeof c.p("max") === "number" ? c.p("max") : undefined,
      pattern: c.p("pattern") == null ? undefined : str(c.p("pattern")),
      message: c.p("message") == null || c.p("message") === "" ? undefined : str(c.p("message")),
      checks: Array.isArray(c.p("checks")) ? (c.p("checks") as Check[]) : undefined,
    });
    const problem = () => fieldError(c.p("value"), rules());
    const shown = () => (c.p("error") ? str(c.p("error")) : touched() ? problem() : "");
    return (
      <div class="flex flex-col gap-1">
        <Show when={c.p("label")}>
          <Input.Label>
            {str(c.p("label"))}
            <Show when={c.p("required") === true}>
              <span class="ml-0.5 text-danger-subtle-text" aria-hidden="true">*</span>
            </Show>
          </Input.Label>
        </Show>
        <Input.Field
          type={c.p("inputType") ?? "text"}
          placeholder={str(c.p("placeholder"))}
          value={str(c.p("value"))}
          disabled={c.p("disabled") === true}
          aria-invalid={shown() ? "true" : undefined}
          aria-required={c.p("required") === true ? "true" : undefined}
          onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => {
            const value = e.currentTarget.value;
            c.emit("change", { value, valid: fieldError(value, rules()) === "" });
          }}
          onBlur={(e: FocusEvent & { currentTarget: HTMLInputElement }) => {
            setTouched(true);
            const value = e.currentTarget.value;
            c.emit("blur", { value, valid: fieldError(value, rules()) === "" });
          }}
        />
        <Show when={shown()}>
          <Input.Error>{shown()}</Input.Error>
        </Show>
      </div>
    );
  },
  // Solid's own Checkbox is a card-style selection group, not a single tick box, so this uses a native input.
  Checkbox: (c) => (
    <label class="flex items-center gap-2 text-xs text-text-primary">
      <input
        type="checkbox"
        class="size-4 accent-primary-600"
        checked={c.p("checked") === true}
        disabled={c.p("disabled") === true}
        onChange={(e) => c.emit("change", { checked: e.currentTarget.checked })}
      />
      {str(c.p("label"))}
    </label>
  ),
  Switch: (c) => {
    const id = createUniqueId();
    return (
    <div class="flex items-center justify-between gap-3">
      <label for={id} class={`text-xs font-medium text-text-primary ${c.p("disabled") === true ? "" : "cursor-pointer"}`}>{str(c.p("label"))}</label>
      <SwitchControl
        id={id}
        checked={c.p("checked") === true}
        isDisabled={c.p("disabled") === true}
        onCheckedChange={(next) => c.emit("change", { checked: next })}
      />
    </div>
    );
  },
  Select: (c) => {
    const items = () => (Array.isArray(c.p("options")) ? (c.p("options") as unknown[]).map((o) => ({ key: str(o), value: str(o) })) : []);
    return (
      <div class="flex flex-col gap-1">
        <Show when={c.p("label")}>
          <span class="text-xs font-medium text-text-primary">{str(c.p("label"))}</span>
        </Show>
        <Select options={items()} value={c.p("value") === undefined ? undefined : str(c.p("value"))} onValueChange={(item) => c.emit("change", { value: item.value })}>
          <SelectTrigger aria-label={str(c.p("label")) || undefined} style="border border-border bg-bg-surface-2 text-text-primary px-3 py-2">
            <SelectPlaceholder>{str(c.p("placeholder"))}</SelectPlaceholder>
          </SelectTrigger>
          <SelectContent style="p-2 min-w-[200px]">
            <For each={items()}>{(item) => <SelectItem item={item}>{item.value}</SelectItem>}</For>
          </SelectContent>
        </Select>
      </div>
    );
  },
  DatePicker: (c) => {
    const { value: now, keep } = held(c);
    const [picked, setPicked] = createSignal(false);
    const rules = () => ({ required: c.p("required") === true, min: c.p("min") == null ? undefined : str(c.p("min")), max: c.p("max") == null ? undefined : str(c.p("max")), message: c.p("message") ? str(c.p("message")) : undefined });
    const shown = () => (c.p("error") ? str(c.p("error")) : picked() || now() ? dateError(now(), rules()) : "");
    return (
      <div class="flex flex-col gap-1">
        <Show when={c.p("label")}>
          <span class="text-xs font-medium text-text-primary">
            {str(c.p("label"))}
            <Show when={c.p("required") === true}>
              <span class="ml-0.5 text-danger-subtle-text" aria-hidden="true">*</span>
            </Show>
          </span>
        </Show>
        <DatePicker
          mode={c.p("mode") === "month" ? "month" : "single"}
          label={str(c.p("label")) || undefined}
          value={parseDate(now())}
          minDate={parseDate(c.p("min")) ?? undefined}
          maxDate={parseDate(c.p("max")) ?? undefined}
          onChange={(d) => {
            setPicked(true);
            const value = formatDate(d);
            keep(value);
            c.emit("change", { value, valid: dateError(value, rules()) === "" });
          }}
        />
        <Show when={shown()}>
          <p class="text-xs text-danger-subtle-text" data-form-error="">{shown()}</p>
        </Show>
      </div>
    );
  },
  MultiSelect: (c) => {
    const { value, keep } = held(c);
    return (
    <MultiSelect
      options={(Array.isArray(c.p("options")) ? (c.p("options") as unknown[]) : []).map((o) => ({ value: str(o), label: str(o) }))}
      value={splitList(value())}
      mode={c.p("mode") === "single" ? "single" : "multiple"}
      placeholder={str(c.p("placeholder")) || "Select..."}
      searchable={c.p("searchable") !== false}
      disabled={c.p("disabled") === true}
      onChange={(values) => {
        keep(values.join(","));
        c.emit("change", { value: values.join(",") });
      }}
    />
    );
  },
  TimePicker: (c) => {
    const { value, keep } = held(c);
    return (
    <div class="flex flex-col gap-1">
      <Show when={c.p("label")}>
        <span class="text-xs font-medium text-text-primary">{str(c.p("label"))}</span>
      </Show>
      <TimePicker format={c.p("format") === "12h" ? "12h" : "24h"} value={toTime(value())} onChange={(v) => {
        keep(fromTime(v));
        c.emit("change", { value: fromTime(v) });
      }} />
    </div>
    );
  },
};
