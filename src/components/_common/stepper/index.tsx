import { omit, ParentComponent, createSignal, onSettled, Show, untrack } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { JSX } from "@solidjs/web/jsx-runtime";
import { As, PolymorphicComponent } from "../../../types";
import { PrimitiveDivProps } from "../../../types/primitive";
import { _CN } from "../../../utils/cn";
import { StepperContext, StepRecord, StepStatus, useStepper } from "./context";
import { Button } from "../button";

type StepperType = {
  children?: JSX.Element;
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  onSave?: () => void;
  /** The steps in their order, when they are known: the list is then complete from the first drawing, before the items register themselves. */
  steps?: string[];
};

const Stepper: ParentComponent<StepperType> = (props) => {
  const [activeStep, setActiveStep] = createSignal<string>(props?.defaultValue || "");
  const [steps, setSteps] = createSignal<StepRecord[]>(untrack(() => props.steps ?? []).map((value, index) => ({ value, index })));
  const orientation = () => props?.orientation || "horizontal";

  const registerStep = (step: StepRecord) => {
    let index = 0;
    setSteps((prev) => {
      const existing = prev.findIndex((s) => s.value === step.value);
      if (existing !== -1) {
        index = existing;
        return prev;
      }
      index = prev.length;
      return [...prev, { ...step, index }];
    });
    if (index === 0 && !props?.defaultValue) {
      setActiveStep(step.value);
    }
    return index;
  };

  const registerStepEl = (value: string, el: HTMLElement) => {
    setSteps((prev) => prev.map((s) => (s.value === value ? { ...s, el } : s)));
  };

  const getStatus = (value: string): StepStatus => {
    const activeIndex = steps().findIndex((s) => s.value === activeStep());
    const stepIndex = steps().findIndex((s) => s.value === value);
    if (stepIndex < activeIndex) return "completed";
    if (stepIndex === activeIndex) return "active";
    return "upcoming";
  };

  return (
    <StepperContext
      value={{
        activeStep,
        setActiveStep,
        registerStep,
        registerStepEl,
        steps,
        orientation,
        getStatus,
        onSave: props?.onSave,
      }}>
      {props?.children}
    </StepperContext>
  );
};

interface StepperListBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
}
type StepperListProps = PolymorphicComponent<StepperListBaseProps, "div">;

const StepperList = (props: StepperListProps) => {
  const rest = omit(props, "children", "style", "ref", "as");
  const ctx = useStepper();

  return (
    <Dynamic
      component={props?.as || "div"}
      role="list"
      aria-orientation={ctx.orientation()}
      ref={props?.ref}
      class={_CN(
        "relative flex",
        ctx.orientation() === "vertical" ? "flex-col items-start w-full" : "flex-row items-start w-full",
        props?.style
      )}
      {...rest}>
      {props?.children}
    </Dynamic>
  );
};

interface StepperItemBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
  value: string;
  label?: string;
}
type StepperItemProps = PolymorphicComponent<StepperItemBaseProps, "div">;

const StepperItem = (props: StepperItemProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "value", "label");
  const ctx = useStepper();

  const [index, setIndex] = createSignal(untrack(() => ctx.steps().findIndex((s) => s.value === props.value)));
  let elRef: HTMLElement | undefined;

  onSettled(() => {
    setIndex(ctx.registerStep({ value: props.value, index: -1, label: props.label }));
    if (elRef) ctx.registerStepEl(props.value, elRef);
  });

  const status = () => ctx.getStatus(props.value);
  const isLast = () => index() === ctx.steps().length - 1;

  const circleClass = () =>
    _CN(
      "relative z-10 flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold border-2 transition-all duration-300 shrink-0",
      status() === "completed"
        ? "bg-primary-600 border-primary-600 text-on-primary"
        : status() === "active"
          ? "bg-bg-surface border-primary-600 text-primary-600 dark:text-primary-300"
          : "bg-bg-surface border-border text-text-tertiary"
    );

  return (
    <Dynamic
      component={props?.as || "div"}
      ref={(el: HTMLElement) => {
        elRef = el;
        props?.ref?.(el);
      }}
      role="listitem"
      data-status={status()}
      class={_CN(
        "flex",
        ctx.orientation() === "vertical"
          ? "flex-col items-start w-full"
          : isLast()
            ? "flex-row items-start shrink-0"
            : "flex-row items-start flex-1 min-w-0",
        props?.style
      )}
      {...rest}>
      <div
        class={_CN(
          "flex items-center shrink-0",
          ctx.orientation() === "vertical" ? "flex-row gap-3" : "flex-col gap-1.5"
        )}>
        <Button
          variant="unstyled"
          size="none"
          class={circleClass()}
          onClick={() => {
            if (status() === "completed") ctx.setActiveStep(props.value);
          }}
          aria-current={status() === "active" ? "step" : undefined}
          aria-label={props.label || props.value}>
          <Show when={status() === "completed"} fallback={<span>{index() + 1}</span>}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7l3.5 3.5L12 3" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </Show>
        </Button>

        <Show when={props.label}>
          <span
            class={_CN(
              "text-xs font-medium whitespace-nowrap transition-colors duration-300",
              status() === "active" ? "text-primary-600 dark:text-primary-300 font-semibold" : status() === "completed" ? "text-text-primary" : "text-text-tertiary"
            )}>
            {props.label}
          </span>
        </Show>
      </div>

      <Show when={!isLast()}>
        <div
          aria-hidden="true"
          class={_CN(
            "overflow-hidden rounded-full bg-border",
            ctx.orientation() === "vertical" ? "w-0.5 h-8 ml-4 my-1.5" : "h-0.5 flex-1 mx-3 mt-4"
          )}>
          <div
            class={_CN(
              "bg-primary-600 transition-all duration-[320ms] ease-[var(--ease-out)]",
              ctx.orientation() === "vertical"
                ? status() === "completed" ? "w-full h-full" : "w-full h-0"
                : status() === "completed" ? "h-full w-full" : "h-full w-0"
            )}
          />
        </div>
      </Show>
    </Dynamic>
  );
};

interface StepperContentBaseProps extends PrimitiveDivProps, As {
  children?: JSX.Element;
  style?: string;
  ref?: (el: HTMLElement) => void;
  value: string;
}
type StepperContentProps = PolymorphicComponent<StepperContentBaseProps, "div">;

const StepperContent = (props: StepperContentProps) => {
  const rest = omit(props, "children", "style", "ref", "as", "value");
  const { activeStep } = useStepper();

  return (
    <Show when={activeStep() === props.value}>
      <Dynamic
        component={props?.as || "div"}
        ref={props?.ref}
        role="tabpanel"
        tabindex={0}
        data-state="active"
        class={_CN("focus:outline-none", props?.style)}
        {...rest}>
        {props?.children}
      </Dynamic>
    </Show>
  );
};

interface StepperNavBaseProps extends PrimitiveDivProps, As {
  style?: string;
  ref?: (el: HTMLElement) => void;
  prevLabel?: string;
  nextLabel?: string;
  saveLabel?: string;
  onNext?: (currentValue: string, nextValue: string) => boolean | void;
  onPrev?: (currentValue: string, prevValue: string) => boolean | void;
}
type StepperNavProps = PolymorphicComponent<StepperNavBaseProps, "div">;

const StepperNav = (props: StepperNavProps) => {
  const rest = omit(props, "style", "ref", "as", "prevLabel", "nextLabel", "saveLabel", "onNext", "onPrev");
  const ctx = useStepper();

  const currentIndex = () => ctx.steps().findIndex((s) => s.value === ctx.activeStep());
  const isFirst = () => currentIndex() === 0;
  const isLast = () => currentIndex() === ctx.steps().length - 1;

  const goNext = () => {
    const next = ctx.steps()[currentIndex() + 1];
    if (!next) return;
    if (props?.onNext) {
      const result = props.onNext(ctx.activeStep(), next.value);
      if (result === false) return;
    }
    ctx.setActiveStep(next.value);
  };

  const goPrev = () => {
    const prev = ctx.steps()[currentIndex() - 1];
    if (!prev) return;
    if (props?.onPrev) {
      const result = props.onPrev(ctx.activeStep(), prev.value);
      if (result === false) return;
    }
    ctx.setActiveStep(prev.value);
  };

  return (
    <Dynamic component={props?.as || "div"} ref={props?.ref} class={_CN("flex items-center justify-between mt-6", props?.style)} {...rest}>
      <Show when={!isFirst()} fallback={<div />}>
        <Button
          variant="unstyled"
          size="none"
          onClick={goPrev}
          class="cursor-pointer px-4 py-1.5 rounded text-sm border border-border text-text-secondary hover:bg-bg-surface-2 transition-colors">
          {props?.prevLabel || "← Prev"}
        </Button>
      </Show>

      <Show
        when={!isLast()}
        fallback={
          <Button
            variant="unstyled"
            size="none"
            onClick={() => ctx.onSave?.()}
            class="cursor-pointer px-4 py-1.5 rounded text-sm bg-primary-600 text-white hover:bg-primary-500 transition-colors">
            {props?.saveLabel || "Save"}
          </Button>
        }>
        <Button
          variant="unstyled"
          size="none"
          onClick={goNext}
          class="cursor-pointer px-4 py-1.5 rounded text-sm bg-primary-600 text-white hover:bg-primary-500 transition-colors">
          {props?.nextLabel || "Next →"}
        </Button>
      </Show>
    </Dynamic>
  );
};

export { Stepper, StepperList, StepperItem, StepperContent, StepperNav, useStepper };
