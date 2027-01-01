import { JSX } from "@solidjs/web/jsx-runtime";
import { createSignal, onSettled, ParentComponent } from "solid-js";
import { InputType } from "../../../constants/app";
import { attachMotionPress } from "../../../utils/motion";
import { SwitchContext } from "./context";

type SwitchProps = {
  /** id of the input, for a <label for> beside the switch */
  id?: string;
  isDisabled?: boolean;
  defaultChecked?: boolean;
  children?: JSX.Element;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

const Switch: ParentComponent<SwitchProps> = (props) => {
  const [internalCheck, setInternalCheck] = createSignal(props?.defaultChecked ?? false);
  const isDisabled = () => props.isDisabled === true;
  const isControlled = () => props.checked !== undefined;
  const checked = () => (isControlled() ? props.checked! : internalCheck());

  const toggle = () => {
    if (isDisabled()) return;
    const next = !checked();
    if (!isControlled()) setInternalCheck(next);
    props.onCheckedChange?.(next);
  };

  let labelEl: HTMLLabelElement | undefined;

  onSettled(() => {
    if (labelEl) return attachMotionPress(labelEl, () => !isDisabled());
  });

  return (
    <SwitchContext value={{ checked, toggle }}>
      {/* not a stop for Tab itself: the press animation would make the label one, next to the input in it */}
      <label ref={(el) => (labelEl = el)} tabindex="-1" class="relative inline-block w-10 h-6 cursor-pointer rounded">
        <input
          id={props.id}
          type={InputType.CHECKBOX}
          class="sr-only peer"
          checked={checked()}
          disabled={isDisabled()}
          onChange={toggle}
        />
        {props?.children ?? (
          <>
            <div class="w-full h-full bg-bg-surface-3 border border-border transition-colors duration-[180ms] ease-[var(--ease-out)] peer-checked:bg-primary-600 peer-checked:border-primary-600 rounded" />
            <div class="absolute top-1 left-1 w-4 h-4 bg-white transition-transform duration-[180ms] ease-[var(--ease-out)] peer-checked:translate-x-4 shadow-sm rounded-xs" />
          </>
        )}
      </label>
    </SwitchContext>
  );
};

export default Switch;
