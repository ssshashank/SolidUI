import { createSignal, For, Show } from "solid-js";
import { Button } from "../../components/_common/button";
import { Calendar } from "../../components/_common/calendar";
import { DatePicker, type DateRangeValue } from "../../components/_common/datePicker";
import {
  createForm,
  reset,
  v,
  ValidatedCustomField,
  ValidatedField,
  ValidatedForm,
} from "../../components/_common/form";
import { Input } from "../../components/_common/inputField";
import { MultiSelect, type MultiSelectOption } from "../../components/_common/multiSelect";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectGroup,
  PromptInputSelectItem,
  PromptInputSelectLabel,
  PromptInputSelectTrigger,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  type PromptInputMessage,
  type PromptInputStatus,
} from "../../components/_common/promptInput";
import { formatTimeValue, TimePicker, type TimeRangeValue, type TimeValue } from "../../components/_common/timePicker";
import { UploadMedia } from "../../components/_common/uploadMedia";
import { notifySooner } from "../sooner";
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
  CheckboxItem,
  CheckboxLabel,
} from "../../components/_common/checkbox";
import type { CheckboxItemRecord } from "../../components/_common/checkbox/context";
import { Label } from "../../components/_common/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectPlaceholder,
  SelectTrigger,
} from "../../components/_common/select";
import type { SelectItemRecord } from "../../components/_common/select/context";
import Switch from "../../components/_common/switch";
import { PlusIcon } from "../../components/_icons/plus";
import { TrashIcon } from "../../components/_icons/trash";

export function ButtonPreview() {
  const [loading, setLoading] = createSignal(false);
  const [clicks, setClicks] = createSignal(0);

  return (
    <div class="flex flex-col gap-6">
      <div>
        <p class="mb-2.5 text-xs font-medium uppercase tracking-wider text-text-tertiary">
          Variants
        </p>
        <div class="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Primary
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Secondary
          </Button>
          <Button variant="success" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Success
          </Button>
          <Button variant="warning" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Warning
          </Button>
          <Button variant="info" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Info
          </Button>
          <Button variant="danger" size="sm" onClick={() => setClicks((c) => c + 1)}>
            <TrashIcon size={13} />
            Danger
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setClicks((c) => c + 1)}>
            Ghost
          </Button>
          <Button variant="secondary" size="icon" title="Add" onClick={() => setClicks((c) => c + 1)}>
            <PlusIcon size={15} />
          </Button>
        </div>
      </div>

      <div>
        <p class="mb-2.5 text-xs font-medium uppercase tracking-wider text-text-tertiary">
          Sizes &amp; States
        </p>
        <div class="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="sm">
            Small (sm)
          </Button>
          <Button variant="secondary" size="md">
            Medium (md)
          </Button>
          <Button variant="secondary" size="sm" disabled>
            Disabled
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={loading()}
            onClick={() => setLoading((v) => !v)}
          >
            {loading() ? "Loading..." : "Trigger Loading"}
          </Button>
        </div>
      </div>

      <div class="flex items-center justify-between rounded-md border border-border-subtle bg-bg-base px-3 py-2 text-xs text-text-secondary">
        <span>Total button clicks: {clicks()}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setLoading(false);
            setClicks(0);
          }}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}

const CHECKBOX_OPTIONS: CheckboxItemRecord[] = [
  { key: "read", value: "Read containers & logs" },
  { key: "write", value: "Start / stop workloads" },
  { key: "admin", value: "Prune unused volumes" },
];

export function CheckboxPreview() {
  const [selected, setSelected] = createSignal<CheckboxItemRecord[]>([CHECKBOX_OPTIONS[0]]);
  const [isMultiple, setIsMultiple] = createSignal(true);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <span class="text-xs text-text-secondary">
          Selected:{" "}
          <span class="font-mono text-text-primary">
            {selected().length ? selected().map((s) => s.key).join(", ") : "none"}
          </span>
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setIsMultiple((m) => !m);
            setSelected([]);
          }}
        >
          Mode: {isMultiple() ? "Multi" : "Single"}
        </Button>
      </div>

      <Checkbox
        isMultiple={isMultiple()}
        selectedColor="var(--color-primary-600)"
        value={selected}
        onValueChange={setSelected}
      >
        <CheckboxGroup>
          <For each={CHECKBOX_OPTIONS}>
            {(item) => (
              <CheckboxItem item={item} style="rounded-lg p-3.5">
                <CheckboxLabel>{item.value}</CheckboxLabel>
                <span class="mt-0.5 block font-mono text-[11px] text-text-tertiary">
                  scope:{item.key}
                </span>
                <CheckboxIndicator />
              </CheckboxItem>
            )}
          </For>
        </CheckboxGroup>
      </Checkbox>
    </div>
  );
}

const SELECT_OPTIONS: SelectItemRecord[] = [
  { key: "solid", value: "Solid 2.0" },
  { key: "vite", value: "Vite 8" },
  { key: "tailwind", value: "Tailwind CSS v4" },
  { key: "router", value: "@solidjs/router" },
];

export function SelectPreview() {
  const [singleVal, setSingleVal] = createSignal("Solid 2.0");
  const [multiVal, setMultiVal] = createSignal<string[]>(["Solid 2.0", "Vite 8"]);

  return (
    <div class="flex flex-col gap-5">
      <div>
        <p class="mb-2 text-xs font-medium text-text-secondary">Single Select</p>
        <Select
          options={SELECT_OPTIONS}
          value={singleVal()}
          selectedColor="bg-primary-600"
          onValueChange={(item) => setSingleVal(item.value)}
        >
          <SelectTrigger style="border border-border bg-bg-surface-2 text-text-primary px-3 py-2 rounded-md">
            <SelectPlaceholder>Choose a library...</SelectPlaceholder>
          </SelectTrigger>
          <SelectContent style="p-1.5 min-w-[220px]">
            <For each={SELECT_OPTIONS}>
              {(item) => <SelectItem item={item}>{item.value}</SelectItem>}
            </For>
          </SelectContent>
        </Select>
      </div>

      <div>
        <p class="mb-2 text-xs font-medium text-text-secondary">Multi Select</p>
        <Select
          isMultiple
          options={SELECT_OPTIONS}
          value={multiVal()}
          selectedColor="bg-primary-600"
          onValueChange={(item) =>
            setMultiVal((prev) =>
              prev.includes(item.value)
                ? prev.filter((v) => v !== item.value)
                : [...prev, item.value]
            )
          }
        >
          <SelectTrigger style="border border-border bg-bg-surface-2 text-text-primary px-3 py-2 rounded-md min-h-[38px]">
            <SelectPlaceholder style="flex flex-wrap gap-1.5">Pick packages...</SelectPlaceholder>
          </SelectTrigger>
          <SelectContent style="p-1.5 min-w-[220px]">
            <For each={SELECT_OPTIONS}>
              {(item) => <SelectItem item={item}>{item.value}</SelectItem>}
            </For>
          </SelectContent>
        </Select>
      </div>

      <div class="rounded-md border border-border-subtle bg-bg-base px-3 py-2 text-xs text-text-secondary">
        Single: <span class="font-mono text-text-primary">{singleVal()}</span> · Multi:{" "}
        <span class="font-mono text-text-primary">{multiVal().join(", ") || "none"}</span>
      </div>
    </div>
  );
}

export function SwitchPreview() {
  const [autoRefresh, setAutoRefresh] = createSignal(true);
  const [compactMode, setCompactMode] = createSignal(false);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between rounded-lg border border-border bg-bg-surface-2 px-4 py-3">
        <div>
          <p class="text-sm font-medium text-text-primary">Auto-refresh stream</p>
          <p class="text-xs text-text-tertiary">Controlled via checked + onCheckedChange</p>
        </div>
        <Switch checked={autoRefresh()} onCheckedChange={setAutoRefresh} />
      </div>

      <div class="flex items-center justify-between rounded-lg border border-border bg-bg-surface-2 px-4 py-3">
        <div>
          <p class="text-sm font-medium text-text-primary">Compact density</p>
          <p class="text-xs text-text-tertiary">Current: {compactMode() ? "On" : "Off"}</p>
        </div>
        <Switch defaultChecked={false} onCheckedChange={setCompactMode} />
      </div>

      <div class="flex items-center justify-between rounded-lg border border-border bg-bg-surface-2 px-4 py-3 opacity-60">
        <div>
          <p class="text-sm font-medium text-text-primary">Disabled state</p>
          <p class="text-xs text-text-tertiary">isDisabled=&#123;true&#125;</p>
        </div>
        <Switch defaultChecked isDisabled />
      </div>
    </div>
  );
}

export function LabelPreview() {
  const [value, setValue] = createSignal("beacon-prod-01");

  return (
    <div class="flex flex-col gap-4 max-w-sm">
      <div class="flex flex-col gap-1.5">
        <Label for="preview-host-input" style="font-medium text-text-primary">
          Host Identifier
        </Label>
        <input
          id="preview-host-input"
          type="text"
          value={value()}
          onInput={(e) => setValue(e.currentTarget.value)}
          class="rounded-md border border-border bg-bg-surface-2 px-3 py-2 text-sm text-text-primary outline-none focus:border-primary-500"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <Label as="span" style="text-xs uppercase tracking-wider text-primary-400">
          Polymorphic Label (as="span")
        </Label>
        <p class="text-xs text-text-secondary">
          Live input value: <span class="font-mono text-text-primary">{value()}</span>
        </p>
      </div>
    </div>
  );
}

export function InputPreview() {
  const [email, setEmail] = createSignal("");
  const [submitted, setSubmitted] = createSignal(false);

  const errorMessage = () => {
    if (!submitted()) return "";
    const val = email().trim();
    if (!val) return "Email address is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "Enter a valid email address.";
    return "";
  };

  return (
    <form
      class="flex max-w-sm flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!errorMessage()) {
          notifySooner(`Saved email: ${email()}`, "success", 2000);
        }
      }}
    >
      <Input.Root>
        <div class="flex flex-col gap-1.5">
          <Input.Label for="preview-email-field">Workspace Email</Input.Label>
          <Input.Field
            id="preview-email-field"
            type="email"
            placeholder="alex@company.dev"
            value={email()}
            onInput={(e) => setEmail(e.currentTarget.value)}
          />
          {errorMessage() && <Input.Error>{errorMessage()}</Input.Error>}
        </div>
      </Input.Root>
      <div class="flex items-center gap-2">
        <Button type="submit" variant="primary" size="sm">
          Validate
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setEmail("");
            setSubmitted(false);
          }}
        >
          Reset
        </Button>
      </div>
    </form>
  );
}

export function CalendarPreview() {
  const [date, setDate] = createSignal<Date | null>(new Date());

  return (
    <div class="flex flex-col gap-5">
      <div class="max-w-xs">
        <Calendar.Root
          value={date()}
          onChange={(next) => {
            setDate(next);
            notifySooner(`Selected ${next.toLocaleDateString()}`, "info", 1800);
          }}
        >
          <Calendar.Label class="mb-1.5 block text-xs font-medium text-text-secondary">
            Portaled Date Picker Trigger
          </Calendar.Label>
          <Calendar.Trigger />
          <Calendar.Body>
            <Calendar.Panel />
          </Calendar.Body>
        </Calendar.Root>
      </div>

      <div>
        <p class="mb-2 text-xs font-medium text-text-secondary">
          Inline Calendar Panel · Selected:{" "}
          <span class="font-mono text-text-primary">
            {date() ? date()!.toLocaleDateString(undefined, { dateStyle: "medium" }) : "None"}
          </span>
        </p>
        <div class="max-w-[292px] rounded-lg border border-border bg-bg-surface p-3">
          <Calendar.Root
            value={date()}
            onChange={(next) => {
              setDate(next);
              notifySooner(`Selected ${next.toLocaleDateString()}`, "info", 1800);
            }}
          >
            <Calendar.Panel />
          </Calendar.Root>
        </div>
      </div>
    </div>
  );
}

export function UploadMediaPreview() {
  let fileInputRef: HTMLInputElement | undefined;
  const [count, setCount] = createSignal(0);

  return (
    <UploadMedia.Root
      isMultiple
      onRecordsChange={(records) => setCount(records.length)}
    >
      <div class="flex flex-col gap-3">
        <UploadMedia.Label class="text-xs font-medium text-text-secondary">
          Attachments ({count()})
        </UploadMedia.Label>
        <div class="flex flex-wrap items-center gap-2">
          <UploadMedia.Input
            ref={(el) => {
              fileInputRef = el;
            }}
            accept="image/*"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => fileInputRef?.click()}
          >
            Select Images
          </Button>
          <span class="text-xs text-text-tertiary">
            Supports single or multiple previews with automatic object URL cleanup.
          </span>
        </div>
        <UploadMedia.Preview />
      </div>
    </UploadMedia.Root>
  );
}

const MULTI_SELECT_OPTIONS: MultiSelectOption[] = [
  { value: "solid", label: "Solid 2.0", description: "Fine-grained signals", group: "Frameworks" },
  { value: "vite", label: "Vite 8", description: "Build & HMR engine", group: "Tooling" },
  { value: "tailwind", label: "Tailwind v4", description: "CSS-first styling", group: "Styling" },
  { value: "motion", label: "Motion", description: "Spring microanimations", group: "Styling" },
  { value: "vitest", label: "Vitest", description: "Unit & component tests", group: "Tooling" },
  { value: "router", label: "Solid Router", description: "Nested file routing", group: "Frameworks" },
];

export function MultiSelectPreview() {
  const [mode, setMode] = createSignal<"single" | "multiple">("multiple");
  const [creatable, setCreatable] = createSignal(true);
  const [selected, setSelected] = createSignal<string[]>(["solid", "tailwind"]);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <Button
            variant={mode() === "multiple" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setMode("multiple")}
          >
            Multiple
          </Button>
          <Button
            variant={mode() === "single" ? "primary" : "secondary"}
            size="sm"
            onClick={() => setMode("single")}
          >
            Single
          </Button>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCreatable((v) => !v)}
        >
          Creatable: {creatable() ? "On" : "Off"}
        </Button>
      </div>

      <MultiSelect
        options={MULTI_SELECT_OPTIONS}
        mode={mode()}
        creatable={creatable()}
        value={selected()}
        onChange={setSelected}
        placeholder={mode() === "multiple" ? "Search & pick packages..." : "Pick a single package..."}
      />

      <p class="text-xs text-text-secondary">
        Value ({mode()}):{" "}
        <span class="font-mono text-text-primary">
          {selected().length ? selected().join(", ") : "none"}
        </span>
      </p>
    </div>
  );
}

export function DatePickerPreview() {
  const [mode, setMode] = createSignal<"single" | "range" | "multiple" | "month" | "datetime">("single");
  const [inline, setInline] = createSignal(true);
  const [presets, setPresets] = createSignal(true);
  const [singleDate, setSingleDate] = createSignal<Date | null>(new Date());
  const [rangeDate, setRangeDate] = createSignal<DateRangeValue>({
    start: new Date(),
    end: new Date(Date.now() + 3 * 86400000),
  });
  const [multiDates, setMultiDates] = createSignal<Date[]>([new Date()]);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-1.5">
        <For each={["single", "range", "multiple", "month", "datetime"] as const}>
          {(m) => (
            <Button
              variant={mode() === m ? "primary" : "secondary"}
              size="sm"
              onClick={() => setMode(m)}
            >
              {m}
            </Button>
          )}
        </For>
      </div>

      <div class="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setInline((v) => !v)}>
          Display: {inline() ? "Inline" : "Popover"}
        </Button>
        <Show when={mode() === "single" || mode() === "range" || mode() === "datetime"}>
          <Button variant="secondary" size="sm" onClick={() => setPresets((v) => !v)}>
            Presets: {presets() ? "On" : "Off"}
          </Button>
        </Show>
      </div>

      <DatePicker
        mode={mode()}
        inline={inline()}
        presets={presets()}
        value={singleDate()}
        onChange={setSingleDate}
        rangeValue={rangeDate()}
        onRangeChange={setRangeDate}
        multipleValue={multiDates()}
        onMultipleChange={setMultiDates}
      />

      <p class="text-xs text-text-secondary">
        Active mode: <span class="font-mono text-text-primary">{mode()}</span>
        <Show when={mode() === "multiple"}>
          {" · "}
          <span class="font-mono text-text-primary">{multiDates().length} date(s)</span>
        </Show>
      </p>
    </div>
  );
}

export function TimePickerPreview() {
  const [mode, setMode] = createSignal<"single" | "range">("single");
  const [format, setFormat] = createSignal<"24h" | "12h">("12h");
  const [variant, setVariant] = createSignal<"columns" | "steppers">("columns");
  const [showSeconds, setShowSeconds] = createSignal(false);
  const [inline, setInline] = createSignal(true);
  const [singleTime, setSingleTime] = createSignal<TimeValue | null>({ hours: 14, minutes: 30, seconds: 0 });
  const [rangeTime, setRangeTime] = createSignal<TimeRangeValue>({
    start: { hours: 9, minutes: 0, seconds: 0 },
    end: { hours: 17, minutes: 30, seconds: 0 },
  });

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-1.5">
        <Button
          variant={mode() === "single" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("single")}
        >
          Single
        </Button>
        <Button
          variant={mode() === "range" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("range")}
        >
          Range
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setFormat((f) => (f === "12h" ? "24h" : "12h"))}
        >
          Format: {format()}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setVariant((v) => (v === "columns" ? "steppers" : "columns"))}
        >
          UI: {variant()}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowSeconds((s) => !s)}
        >
          Seconds: {showSeconds() ? "On" : "Off"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setInline((i) => !i)}
        >
          {inline() ? "Inline" : "Popover"}
        </Button>
      </div>

      <TimePicker
        mode={mode()}
        format={format()}
        variant={variant()}
        showSeconds={showSeconds()}
        inline={inline()}
        value={singleTime()}
        onChange={setSingleTime}
        rangeValue={rangeTime()}
        onRangeChange={setRangeTime}
      />

      <p class="text-xs text-text-secondary">
        Value:{" "}
        <span class="font-mono text-text-primary">
          {mode() === "single"
            ? formatTimeValue(singleTime(), format(), showSeconds()) || "None"
            : `${formatTimeValue(rangeTime().start, format(), showSeconds()) || "--:--"} → ${formatTimeValue(rangeTime().end, format(), showSeconds()) || "--:--"}`}
        </span>
      </p>
    </div>
  );
}

export function PromptInputPreview() {
  const [text, setText] = createSignal("");
  const [status, setStatus] = createSignal<PromptInputStatus>("ready");
  const [model, setModel] = createSignal("GPT-5");
  const [effort, setEffort] = createSignal("Medium");
  const [lastSubmitted, setLastSubmitted] = createSignal<PromptInputMessage | null>(null);

  let streamTimer: ReturnType<typeof setTimeout> | undefined;

  const statusBadgeClass = (s: PromptInputStatus) => {
    switch (s) {
      case "submitted":
        return "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text";
      case "streaming":
        return "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text";
      case "error":
        return "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text";
      default:
        return "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text";
    }
  };

  const statusDotClass = (s: PromptInputStatus) => {
    switch (s) {
      case "submitted":
        return "bg-info-500";
      case "streaming":
        return "bg-warning-500 animate-pulse";
      case "error":
        return "bg-danger-500";
      default:
        return "bg-success-500";
    }
  };

  const handleSubmit = (msg: PromptInputMessage) => {
    if (!msg.text.trim() && msg.files.length === 0) return;
    setLastSubmitted(msg);
    setText("");
    setStatus("submitted");
    notifySooner(
      `Prompt submitted (${model()} · Effort ${effort()})`,
      "success"
    );

    clearTimeout(streamTimer);
    streamTimer = setTimeout(() => {
      setStatus("streaming");
      streamTimer = setTimeout(() => {
        setStatus("ready");
      }, 1800);
    }, 500);
  };

  const handleStop = () => {
    clearTimeout(streamTimer);
    setStatus("ready");
    notifySooner("Generation stopped", "warning");
  };

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <span class={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${statusBadgeClass(status())}`}>
          <span class={`h-1.5 w-1.5 rounded-full ${statusDotClass(status())}`} />
          {status()}
        </span>
        <div class="flex flex-wrap items-center gap-1.5">
          <For each={["ready", "submitted", "streaming", "error"] as PromptInputStatus[]}>
            {(s) => (
              <button
                type="button"
                onClick={() => setStatus(s)}
                class={[
                  "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  status() === s
                    ? statusBadgeClass(s)
                    : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
                ]}
              >
                {s}
              </button>
            )}
          </For>
        </div>
      </div>

      <PromptInput
        multiple
        onSubmit={handleSubmit}
        onError={(err) => notifySooner(err.message, "error")}
      >
        <PromptInputHeader>
          <span class="rounded bg-bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text-primary">
            {model()}
          </span>
          <span class="text-text-tertiary">Drag &amp; drop files, paste images, or press Enter to send</span>
        </PromptInputHeader>

        <PromptInputBody>
          <PromptInputAttachments />
          <PromptInputTextarea
            value={text()}
            onChange={setText}
            placeholder="Ask the agent to change your code..."
          />
        </PromptInputBody>

        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
          </PromptInputTools>

          <div class="flex flex-wrap items-center gap-2">
            <PromptInputSelect value={model()} onValueChange={setModel}>
              <PromptInputSelectTrigger>{model()}</PromptInputSelectTrigger>
              <PromptInputSelectContent>
                <PromptInputSelectGroup>
                  <PromptInputSelectLabel>OpenAI</PromptInputSelectLabel>
                  <PromptInputSelectItem value="GPT-5">GPT-5</PromptInputSelectItem>
                  <PromptInputSelectItem value="GPT-5 mini">GPT-5 mini</PromptInputSelectItem>
                </PromptInputSelectGroup>
                <PromptInputSelectGroup>
                  <PromptInputSelectLabel>Anthropic</PromptInputSelectLabel>
                  <PromptInputSelectItem value="Claude Sonnet 4.5">Claude Sonnet 4.5</PromptInputSelectItem>
                  <PromptInputSelectItem value="Claude Haiku 4.5">Claude Haiku 4.5</PromptInputSelectItem>
                </PromptInputSelectGroup>
              </PromptInputSelectContent>
            </PromptInputSelect>

            <PromptInputSelect value={effort()} onValueChange={setEffort}>
              <PromptInputSelectTrigger>Effort {effort()}</PromptInputSelectTrigger>
              <PromptInputSelectContent alignEnd class="min-w-[140px]">
                <PromptInputSelectItem value="Low">Low</PromptInputSelectItem>
                <PromptInputSelectItem value="Medium">Medium</PromptInputSelectItem>
                <PromptInputSelectItem value="High">High</PromptInputSelectItem>
              </PromptInputSelectContent>
            </PromptInputSelect>

            <PromptInputSubmit status={status()} onStop={handleStop} />
          </div>
        </PromptInputFooter>
      </PromptInput>

      <Show when={lastSubmitted()}>
        {(msg) => (
          <div class="rounded-lg border border-border-subtle bg-bg-surface-2 px-3 py-2 text-xs text-text-secondary">
            Last sent: <span class="font-medium text-text-primary">{msg().text || "(attachments only)"}</span>
            {msg().files.length > 0 ? ` · ${msg().files.length} file(s)` : ""}
          </div>
        )}
      </Show>
    </div>
  );
}

const FormValidationSchema = v.object({
  fullName: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Full name is required"),
    v.minLength(2, "At least 2 characters required")
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Enter a valid email address")
  ),
  tags: v.pipe(
    v.array(v.string()),
    v.minLength(1, "Select at least 1 stack tag")
  ),
  acceptedTerms: v.literal(true, "Please accept terms to continue"),
});

export function FormValidationPreview() {
  const form = createForm({
    schema: FormValidationSchema,
    initialInput: {
      fullName: "",
      email: "",
      tags: [] as string[],
      acceptedTerms: false as boolean,
    },
  });

  const [submittedPayload, setSubmittedPayload] = createSignal<string | null>(null);

  return (
    <div class="flex flex-col gap-4">
      <ValidatedForm
        of={form}
        onSubmit={(output) => {
          setSubmittedPayload(JSON.stringify(output, null, 2));
        }}
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <ValidatedField
            of={form}
            path={["fullName"]}
            label="Full Name"
            placeholder="Alex Chen"
            required
          />
          <ValidatedField
            of={form}
            path={["email"]}
            label="Work Email"
            type="email"
            placeholder="alex@company.com"
            required
          />
        </div>

        <ValidatedCustomField<typeof FormValidationSchema, string[]>
          of={form}
          path={["tags"]}
          label="Tech Stack (Custom MultiSelect)"
          description="Validated via Valibot array minLength(1)"
          required
        >
          {(field) => (
            <MultiSelect
              options={MULTI_SELECT_OPTIONS}
              value={field.value() ?? []}
              onChange={(next) => field.setValue(next)}
              placeholder="Pick at least one tag..."
            />
          )}
        </ValidatedCustomField>

        <ValidatedCustomField<typeof FormValidationSchema, boolean>
          of={form}
          path={["acceptedTerms"]}
          label="Terms Agreement (Custom Toggle)"
          required
        >
          {(field) => (
            <button
              type="button"
              role="switch"
              aria-checked={field.value() ? "true" : "false"}
              onClick={() => field.setValue(!field.value())}
              class={[
                "inline-flex w-fit items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                field.value()
                  ? "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text"
                  : "border-border bg-bg-surface-2 text-text-secondary hover:text-text-primary",
              ]}
            >
              <span
                class={[
                  "h-2.5 w-2.5 rounded-full",
                  field.value() ? "bg-success-500" : "bg-text-disabled",
                ]}
              />
              {field.value() ? "Terms Accepted" : "Accept Terms & Conditions"}
            </button>
          )}
        </ValidatedCustomField>

        <div class="flex flex-wrap items-center gap-2 pt-1">
          <Button type="submit" variant="primary" size="sm">
            Submit &amp; Validate
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              reset(form);
              setSubmittedPayload(null);
            }}
          >
            Reset
          </Button>
        </div>
      </ValidatedForm>

      <Show when={submittedPayload()}>
        {(json) => (
          <pre class="overflow-x-auto rounded-lg border border-success-subtle-border bg-success-subtle-bg/40 p-3 font-mono text-[11px] text-success-subtle-text">
            {json()}
          </pre>
        )}
      </Show>
    </div>
  );
}
