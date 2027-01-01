import { For, Show, createEffect } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { Stepper, StepperItem, StepperList, StepperNav, useStepper } from "../components/_common/stepper";
import { Tabs, TabsList, TabsTrigger, useTabs } from "../components/_common/tabs";
import { Avatar } from "../components/_common/avatar";
import { Skeleton } from "../components/_common/skeleton";
import { str, type Ctx } from "./components-shared";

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

/** The components drawn through their library module's own context or parts, so the module loads with the file. */
export const CORE: Record<string, (c: Ctx) => JSX.Element> = {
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
  Stepper: (c) => {
    const names = () => (Array.isArray(c.p("steps")) ? (c.p("steps") as unknown[]).map(str) : []);
    return (
      <Stepper defaultValue={str(c.p("value")) || names()[0] || ""} steps={names()} onSave={() => c.emit("save")}>
        <StepperSync c={c} />
        <StepperList>
          <For each={names()}>{(name) => <StepperItem value={name} label={name} />}</For>
        </StepperList>
        <StepperNav />
      </Stepper>
    );
  },
  Tabs: (c) => (
    <Tabs defaultValue={str(c.p("value")) || (Array.isArray(c.p("tabs")) ? str((c.p("tabs") as unknown[])[0]) : "")}>
      <TabsSync c={c} />
      <TabsList>
        <For each={Array.isArray(c.p("tabs")) ? (c.p("tabs") as unknown[]).map(str) : []}>{(name) => <TabsTrigger value={name}>{name}</TabsTrigger>}</For>
      </TabsList>
    </Tabs>
  ),
};
