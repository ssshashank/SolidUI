import { Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { Accordion, AccordionItem } from "../components/_common/accordion";
import { Button, type ButtonSize, type ButtonVariant } from "../components/_common/button";
import { Card } from "../components/_common/card";
import { EmptyState } from "../components/_common/emptyState";
import { Image } from "../components/_common/image";
import { Input } from "../components/_common/inputField";
import { Pills, PillsLabel } from "../components/_common/pills";
import { Progress, type ProgressVariant } from "../components/_common/progress";
import { Spinner } from "../components/_common/spinner";
import SwitchControl from "../components/_common/switch";
import type { LunaAction } from "./types";

/** What every Luna component implementation receives: reactive prop readers, event runners, rendered children. */
export interface Ctx {
  /** Read a prop. Call inside JSX or a memo so it tracks the state it depends on. */
  p: (name: string) => any;
  /** Run the actions attached to an event, with the event payload. */
  emit: (event: string, payload?: Record<string, unknown>) => void;
  children: JSX.Element;
}

const GAP = { sm: "gap-2", md: "gap-3", lg: "gap-5" } as Record<string, string>;
// full class names so Tailwind's scanner sees them
const COLS = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" } as Record<number, string>;
const HEADING = { 1: "text-xl", 2: "text-base", 3: "text-sm" } as Record<number, string>;
const str = (v: unknown) => (v == null ? "" : String(v));

export const LUNA_COMPONENTS: Record<string, (c: Ctx) => JSX.Element> = {
  Stack: (c) => <div class={["flex flex-col", GAP[c.p("gap")] ?? "gap-3"]}>{c.children}</div>,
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
  Input: (c) => (
    <div class="flex flex-col gap-1">
      <Show when={c.p("label")}>
        <Input.Label>{str(c.p("label"))}</Input.Label>
      </Show>
      <Input.Field
        type={c.p("inputType") ?? "text"}
        placeholder={str(c.p("placeholder"))}
        value={str(c.p("value"))}
        disabled={c.p("disabled") === true}
        onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => c.emit("change", { value: e.currentTarget.value })}
      />
    </div>
  ),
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
};

/** Components named in registry/solidui that this kit does not implement yet (see Unsupported in LunaRenderer). */
export const NOT_IMPLEMENTED = ["Select", "DatePicker", "Skeleton", "Avatar", "Tooltip", "Modal"];
export type { LunaAction };
