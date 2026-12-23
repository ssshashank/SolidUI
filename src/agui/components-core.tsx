import { For, Show, createEffect, createSignal } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { Accordion, AccordionItem } from "../components/_common/accordion";
import { BottomSheet } from "../components/_common/bottomSheet";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../components/_common/contextMenu";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger, useDropdown } from "../components/_common/dropdown";
import { Footer } from "../components/_common/footer";
import { Label } from "../components/_common/label";
import { Stepper, StepperItem, StepperList, StepperNav, useStepper } from "../components/_common/stepper";
import { Button, type ButtonSize, type ButtonVariant } from "../components/_common/button";
import { Copyable } from "../components/_common/copyable";
import { MultiSelect } from "../components/_common/multiSelect";
import { StatusDot, type ContainerStatusType } from "../components/_common/statusDot";
import { Tabs, TabsList, TabsTrigger, useTabs } from "../components/_common/tabs";
import { TimePicker } from "../components/_common/timePicker";
import { Avatar } from "../components/_common/avatar";
import { Card } from "../components/_common/card";
import { Drawer } from "../components/_common/drawer";
import { FileTree, type FileTreeNode } from "../components/_common/fileTree";
import { Popover, PopoverContent, PopoverTrigger } from "../components/_common/popover";
import { DatePicker } from "../components/_common/datePicker";
import { EmptyState } from "../components/_common/emptyState";
import { Image } from "../components/_common/image";
import { Input } from "../components/_common/inputField";
import { dateError, fieldError, type Check } from "./validate";
import { Modal } from "../components/_common/modal";
import { Pills, PillsLabel } from "../components/_common/pills";
import { Progress, type ProgressVariant } from "../components/_common/progress";
import { Spinner } from "../components/_common/spinner";
import { Select, SelectContent, SelectItem, SelectPlaceholder, SelectTrigger } from "../components/_common/select";
import { Skeleton } from "../components/_common/skeleton";
import SwitchControl from "../components/_common/switch";
import Tooltip from "../components/_common/tooltip";
import type { AguiAction } from "./types";

/** What every AGUI component implementation receives: reactive prop readers, event runners, rendered children. */
export interface Ctx {
  /** Read a prop. Call inside JSX or a memo so it tracks the state it depends on. */
  p: (name: string) => any;
  /** Run the actions attached to an event, with the event payload. */
  emit: (event: string, payload?: Record<string, unknown>) => void;
  children: JSX.Element;
  /** The children one by one, for a component that wraps or separates them. Empty where the host does not provide it. */
  parts?: JSX.Element[];
}

const GAP = { sm: "gap-2", md: "gap-3", lg: "gap-5" } as Record<string, string>;
// full class names so Tailwind's scanner sees them
const COLS = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" } as Record<number, string>;
const HEADING = { 1: "text-xl", 2: "text-base", 3: "text-sm" } as Record<number, string>;
const str = (v: unknown) => (v == null ? "" : String(v));
const pad = (n: number) => String(n).padStart(2, "0");
/** AGUI carries dates as YYYY-MM-DD strings. Parsed and formatted in local time so the day never shifts with the time zone. */
export const parseDate = (v: unknown): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(v));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
export const formatDate = (d: Date | null) => (d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "");



/** A list prop as plain objects; anything else is an empty list. */
const rows = (v: unknown): Record<string, any>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
/** Only links that cannot run script or leave for an odd scheme become real links. */
const safeHref = (h: unknown) => (typeof h === "string" && /^(https:|mailto:|\/(?!\/)|#)/.test(h) ? h : undefined);

/** One menu row of a Dropdown: choosing it reports the id and closes the menu (it needs the Dropdown's own context). */
function DropdownRow(props: { item: Record<string, any>; c: Ctx }) {
  const dd = useDropdown();
  return (
    <DropdownItem
      aria-disabled={props.item.disabled === true ? "true" : undefined}
      onClick={() => {
        if (props.item.disabled === true) return;
        props.c.emit("select", { id: str(props.item.id) });
        dd.close();
      }}>
      {str(props.item.label)}
    </DropdownItem>
  );
}

/** Keeps the Stepper's current step in step with the bound `value`, and reports the person's moves as `change`. Lives inside <Stepper>. */
function StepperSync(props: { c: Ctx }) {
  const st = useStepper();
  createEffect(
    () => str(props.c.p("value")),
    (v) => {
      if (v && v !== st.activeStep()) st.setActiveStep(v);
    },
  );
  createEffect(
    () => st.activeStep(),
    (now) => {
      if (now && now !== str(props.c.p("value"))) props.c.emit("change", { value: now });
    },
  );
  return null;
}

/** Keeps the Tabs context in step with the bound `value` prop and reports user picks as `change`. Lives inside <Tabs> so it can use its context. */
function TabsSync(props: { c: Ctx }) {
  const ctx = useTabs();
  createEffect(
    () => str(props.c.p("value")),
    (v) => {
      if (v && v !== ctx.activeTab()) ctx.setActiveTab(v);
    },
  );
  createEffect(
    () => ctx.activeTab(),
    (v) => {
      if (v && v !== str(props.c.p("value"))) props.c.emit("change", { value: v });
    },
  );
  return null;
}
const splitList = (v: unknown) => str(v).split(",").map((s) => s.trim()).filter(Boolean);
const toTime = (v: unknown) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(str(v));
  return m ? { hours: Number(m[1]), minutes: Number(m[2]) } : null;
};
const fromTime = (t: { hours: number; minutes: number } | null) => (t ? `${pad(t.hours)}:${pad(t.minutes)}` : "");

/** The hand-written components of this file; components.tsx adds the ones of components-extra.tsx and components-landing.tsx. */
export const CORE: Record<string, (c: Ctx) => JSX.Element> = {
  Column: (c) => <div class={["flex flex-col", GAP[c.p("gap")] ?? "gap-3"]}>{c.children}</div>,
  // layers: each child in its own wrapper, all in the same grid cell; the first fills it, the others are placed by align (agui-core.css).
  // The children come as `parts` (the host wraps each in display: contents, so CSS could not reach them otherwise).
  Stack: (c) => (
    <div class="agui-layers" data-align={typeof c.p("align") === "string" ? (c.p("align") as string) : "center"}>
      <For each={(c.parts ?? []) as unknown as JSX.Element[]}>{(part) => <div class="agui-layer">{part}</div>}</For>
    </div>
  ),
  Row: (c) => <div class={["flex flex-wrap items-center", GAP[c.p("gap")] ?? "gap-3"]}>{c.children}</div>,
  Grid: (c) => <div class={["grid", GAP[c.p("gap")] ?? "gap-3", COLS[c.p("columns")] ?? "sm:grid-cols-2"]}>{c.children}</div>,
  Card: (c) => (
    <Card style="p-4">
      <Show when={c.p("title")}>
        <h3 class="mb-1 text-sm font-semibold text-text-primary">{str(c.p("title"))}</h3>
      </Show>
      <Show when={c.p("subtitle")}>
        <p class="mb-3 text-xs text-text-secondary">{str(c.p("subtitle"))}</p>
      </Show>
      <div class="space-y-3">{c.children}</div>
    </Card>
  ),
  Heading: (c) => (
    <Dynamic component={`h${c.p("level") ?? 2}`} class={[HEADING[c.p("level") ?? 2], "font-semibold tracking-tight text-text-primary"]}>
      {str(c.p("text"))}
    </Dynamic>
  ),
  Text: (c) => <p class="text-xs leading-relaxed text-text-secondary">{str(c.p("text"))}</p>,
  Badge: (c) => (
    <Pills>
      <PillsLabel title={str(c.p("label"))} />
    </Pills>
  ),
  Divider: () => <hr class="border-border" />,
  Button: (c) => (
    <Button
      variant={(c.p("variant") ?? "primary") as ButtonVariant}
      size={(c.p("size") ?? "sm") as ButtonSize}
      disabled={c.p("disabled") === true}
      loading={c.p("loading") === true}
      onClick={() => c.emit("press")}
    >
      {str(c.p("label"))}
    </Button>
  ),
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
  Switch: (c) => (
    <div class="flex items-center justify-between gap-3">
      <span class="text-xs font-medium text-text-primary">{str(c.p("label"))}</span>
      <SwitchControl
        checked={c.p("checked") === true}
        isDisabled={c.p("disabled") === true}
        onCheckedChange={(next) => c.emit("change", { checked: next })}
      />
    </div>
  ),
  Progress: (c) => (
    <div class="space-y-1">
      <Show when={c.p("label")}>
        <div class="flex items-center justify-between text-xs">
          <span class="text-text-secondary">{str(c.p("label"))}</span>
          <span class="font-mono text-text-primary">{Number(c.p("value") ?? 0)}%</span>
        </div>
      </Show>
      <Progress value={Number(c.p("value") ?? 0)} variant={(c.p("variant") ?? "primary") as ProgressVariant} indeterminate={c.p("indeterminate") === true} />
    </div>
  ),
  Accordion: (c) => (
    <Accordion>
      <AccordionItem title={str(c.p("title"))} open={c.p("open") === true}>
        {c.children}
      </AccordionItem>
    </Accordion>
  ),
  Image: (c) => (
    <Image src={str(c.p("src"))} alt={str(c.p("alt"))} caption={c.p("caption")} aspectRatio={c.p("aspectRatio") ?? "auto"} zoomable={c.p("zoomable") === true} />
  ),
  Spinner: (c) => <Spinner size={Number(c.p("size") ?? 16)} />,
  // catalog.ts documents this prop as 'message'; the component's real prop is 'description'
  EmptyState: (c) => <EmptyState title={str(c.p("title"))} description={c.p("message")} />,
  // Plain table: solidUI's `table` component is a TanStack-style store API, not columns/rows props.
  Table: (c) => {
    const cols = () => (c.p("columns") ?? []) as { key: string; label: string; align?: string }[];
    const rows = () => (c.p("rows") ?? []) as Record<string, unknown>[];
    return (
      <table class="w-full border-collapse text-xs text-text-primary">
        <Show when={c.p("caption")}>
          <caption class="mb-2 text-left text-sm font-semibold">{str(c.p("caption"))}</caption>
        </Show>
        <thead>
          <tr class="border-b border-border">
            <For each={cols()}>{(col) => <th class={["px-2 py-1.5 font-medium text-text-secondary", col.align === "right" ? "text-right" : "text-left"]}>{col.label}</th>}</For>
          </tr>
        </thead>
        <tbody>
          <For each={rows()}>
            {(row) => (
              <tr class="border-b border-border-subtle">
                <For each={cols()}>{(col) => <td class={["px-2 py-1.5", col.align === "right" ? "text-right" : "text-left"]}>{str(row[col.key])}</td>}</For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    );
  },
  Skeleton: (c) => <Skeleton.Text lines={Number(c.p("lines") ?? 3)} />,
  Avatar: (c) => (
    <Avatar.Root shape={c.p("shape") ?? "circle"}>
      <Avatar.Container>
        <Show when={c.p("src")}>
          <Avatar.Image src={str(c.p("src"))} alt={str(c.p("name"))} />
        </Show>
        <Avatar.Fallback text={str(c.p("name"))} />
      </Avatar.Container>
    </Avatar.Root>
  ),
  Tooltip: (c) => (
    <Tooltip as="span" title={str(c.p("title"))} placement={c.p("placement") ?? "top"}>
      {c.children}
    </Tooltip>
  ),
  // The component renders only while open; Escape and backdrop dismissal call onOpenChange(false), which AGUI reports as 'close'.
  Modal: (c) => (
    <Modal.Root open={c.p("open") === true} onOpenChange={(v) => !v && c.emit("close")}>
      <Modal.Body placement={c.p("placement") ?? "center"} class="w-full max-w-md rounded-2xl border border-border bg-bg-surface p-4">
        <Show when={c.p("title")}>
          <h3 class="mb-3 text-sm font-semibold text-text-primary">{str(c.p("title"))}</h3>
        </Show>
        <div class="space-y-3">{c.children}</div>
      </Modal.Body>
    </Modal.Root>
  ),
  Select: (c) => {
    const items = () => (Array.isArray(c.p("options")) ? (c.p("options") as unknown[]).map((o) => ({ key: str(o), value: str(o) })) : []);
    return (
      <div class="flex flex-col gap-1">
        <Show when={c.p("label")}>
          <span class="text-xs font-medium text-text-primary">{str(c.p("label"))}</span>
        </Show>
        <Select options={items()} value={str(c.p("value"))} onValueChange={(item) => c.emit("change", { value: item.value })}>
          <SelectTrigger style="border border-border bg-bg-surface-2 text-text-primary px-3 py-2">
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
    const [picked, setPicked] = createSignal(false);
    const rules = () => ({ required: c.p("required") === true, min: c.p("min") == null ? undefined : str(c.p("min")), max: c.p("max") == null ? undefined : str(c.p("max")), message: c.p("message") ? str(c.p("message")) : undefined });
    const shown = () => (c.p("error") ? str(c.p("error")) : picked() || c.p("value") ? dateError(c.p("value"), rules()) : "");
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
          value={parseDate(c.p("value"))}
          minDate={parseDate(c.p("min")) ?? undefined}
          maxDate={parseDate(c.p("max")) ?? undefined}
          onChange={(d) => {
            setPicked(true);
            const value = formatDate(d);
            c.emit("change", { value, valid: dateError(value, rules()) === "" });
          }}
        />
        <Show when={shown()}>
          <p class="text-xs text-danger-subtle-text" data-form-error="">{shown()}</p>
        </Show>
      </div>
    );
  },
  // Compound: the panel is Drawer + Content + Header + Title + Body; closing it (button, Escape, backdrop) fires "close"
  Drawer: (c) => (
    <Drawer open={c.p("open") === true} side={c.p("side") ?? "right"} size={c.p("size") ?? "md"} onOpenChange={(v) => !v && c.emit("close")}>
      <Drawer.Content side={c.p("side") ?? "right"} size={c.p("size") ?? "md"}>
        <Show when={c.p("title")}>
          <Drawer.Header>
            <Drawer.Title>{str(c.p("title"))}</Drawer.Title>
          </Drawer.Header>
        </Show>
        <Drawer.Body>{c.children}</Drawer.Body>
      </Drawer.Content>
    </Drawer>
  ),
  Label: (c) => (
    <Label for={str(c.p("for")) || undefined}>
      {str(c.p("text"))}
      <Show when={c.p("required") === true}>
        <span class="text-danger" aria-hidden="true">
          {" *"}
        </span>
      </Show>
    </Label>
  ),
  Dropdown: (c) => (
    <Dropdown>
      <DropdownTrigger>{str(c.p("label"))}</DropdownTrigger>
      <DropdownContent>
        <For each={rows(c.p("items"))}>{(it) => <DropdownRow item={it} c={c} />}</For>
      </DropdownContent>
    </Dropdown>
  ),
  ContextMenu: (c) => (
    <ContextMenu>
      <ContextMenuTrigger>{c.children}</ContextMenuTrigger>
      <ContextMenuContent>
        <For each={rows(c.p("items"))}>
          {(it) => (
            <ContextMenuItem variant={it.destructive === true ? "destructive" : "default"} disabled={it.disabled === true} onSelect={() => c.emit("select", { id: str(it.id) })}>
              {str(it.label)}
            </ContextMenuItem>
          )}
        </For>
      </ContextMenuContent>
    </ContextMenu>
  ),
  BottomSheet: (c) => (
    <BottomSheet.Root open={c.p("open") === true} onOpenChange={(v: boolean) => !v && c.emit("close")}>
      <BottomSheet.Body>
        <Show when={c.p("title")}>
          <h2 class="mb-3 text-base font-semibold text-text-primary">{str(c.p("title"))}</h2>
        </Show>
        {c.children}
      </BottomSheet.Body>
    </BottomSheet.Root>
  ),
  Stepper: (c) => {
    const names = () => (Array.isArray(c.p("steps")) ? (c.p("steps") as unknown[]).map(str) : []);
    return (
      <Stepper defaultValue={str(c.p("value")) || names()[0] || ""} onSave={() => c.emit("save")}>
        <StepperSync c={c} />
        <StepperList>
          <For each={names()}>{(name) => <StepperItem value={name} label={name} />}</For>
        </StepperList>
        <StepperNav />
      </Stepper>
    );
  },
  Footer: (c) => (
    <Footer
      brand={c.p("brand") ? <span>{str(c.p("brand"))}</span> : undefined}
      tagline={c.p("tagline") == null ? undefined : str(c.p("tagline"))}
      statusLabel={c.p("statusLabel") == null ? undefined : str(c.p("statusLabel"))}
      columns={rows(c.p("columns")).map((col) => ({
        title: str(col.title),
        links: rows(col.links).map((l) => ({ label: str(l.label), href: safeHref(l.href) ?? "#" })),
      }))}
      bottomLeft={c.p("copyright") == null ? undefined : str(c.p("copyright"))}
    />
  ),
  Popover: (c) => (
    <Popover>
      <PopoverTrigger>{str(c.p("label"))}</PopoverTrigger>
      <PopoverContent>{c.children}</PopoverContent>
    </Popover>
  ),
  // solidUI's Breadcrumb reads the router; a document gives a plain list, so the kit draws it. Only safe links are made links.
  Breadcrumb: (c) => {
    const items = () => (Array.isArray(c.p("items")) ? (c.p("items") as { label?: unknown; href?: unknown }[]) : []);
    const safe = (h: unknown) => (typeof h === "string" && /^(https:|mailto:|\/(?!\/)|#)/.test(h) ? h : undefined);
    return (
      <nav aria-label="Breadcrumb">
        <ol class="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
          <For each={items()}>
            {(it, i) => (
              <li class="flex items-center gap-1.5">
                <Show when={i() > 0}>
                  <span aria-hidden="true">/</span>
                </Show>
                <Show when={safe(it.href) && i() < items().length - 1} fallback={<span aria-current={i() === items().length - 1 ? "page" : undefined} class={i() === items().length - 1 ? "text-text-primary" : ""}>{str(it.label)}</span>}>
                  <a href={safe(it.href)} class="hover:text-text-primary hover:underline">{str(it.label)}</a>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </nav>
    );
  },
  // The document gives a flat list (id, name, type, parent); FileTree wants nested nodes
  FileTree: (c) => {
    const nodes = () => {
      const flat = (Array.isArray(c.p("nodes")) ? c.p("nodes") : []) as { id: string; name: string; type: string; parent?: string; badge?: string }[];
      const byId = new Map<string, FileTreeNode>();
      for (const n of flat) byId.set(String(n.id), { id: String(n.id), name: str(n.name), type: n.type === "folder" ? "folder" : "file", badge: n.badge, children: n.type === "folder" ? [] : undefined });
      const top: FileTreeNode[] = [];
      for (const n of flat) {
        const me = byId.get(String(n.id))!;
        const parent = n.parent != null ? byId.get(String(n.parent)) : undefined;
        if (parent && parent.type === "folder" && parent !== me) parent.children!.push(me);
        else top.push(me);
      }
      return top;
    };
    return <FileTree nodes={nodes()} onSelect={(node) => c.emit("select", { id: node.id })} />;
  },
  Tabs: (c) => (
    <Tabs defaultValue={str(c.p("value")) || (Array.isArray(c.p("tabs")) ? str((c.p("tabs") as unknown[])[0]) : "")}>
      <TabsSync c={c} />
      <TabsList>
        <For each={Array.isArray(c.p("tabs")) ? (c.p("tabs") as unknown[]).map(str) : []}>{(name) => <TabsTrigger value={name}>{name}</TabsTrigger>}</For>
      </TabsList>
    </Tabs>
  ),
  MultiSelect: (c) => (
    <MultiSelect
      options={(Array.isArray(c.p("options")) ? (c.p("options") as unknown[]) : []).map((o) => ({ value: str(o), label: str(o) }))}
      value={splitList(c.p("value"))}
      mode={c.p("mode") === "single" ? "single" : "multiple"}
      placeholder={str(c.p("placeholder")) || "Select..."}
      searchable={c.p("searchable") !== false}
      disabled={c.p("disabled") === true}
      onChange={(values) => c.emit("change", { value: values.join(",") })}
    />
  ),
  TimePicker: (c) => (
    <div class="flex flex-col gap-1">
      <Show when={c.p("label")}>
        <span class="text-xs font-medium text-text-primary">{str(c.p("label"))}</span>
      </Show>
      <TimePicker format={c.p("format") === "12h" ? "12h" : "24h"} value={toTime(c.p("value"))} onChange={(v) => c.emit("change", { value: fromTime(v) })} />
    </div>
  ),
  StatusDot: (c) => (
    <span class="inline-flex items-center gap-2">
      <StatusDot status={str(c.p("status")) as ContainerStatusType} size={Number(c.p("size")) || 8} />
      <Show when={c.p("label")}>
        <span class="text-xs text-text-secondary">{str(c.p("label"))}</span>
      </Show>
    </span>
  ),
  Copyable: (c) => <Copyable value={str(c.p("value"))} display={c.p("display") == null ? undefined : str(c.p("display"))} showOnHover={false} iconPosition="end" />,
};

/** Components named in registry/solidui that this kit does not implement yet (see Unsupported in AguiRenderer). */
export const NOT_IMPLEMENTED: string[] = [];
export type { AguiAction };
