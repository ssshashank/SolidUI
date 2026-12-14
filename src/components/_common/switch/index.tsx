import { JSX } from "@solidjs/web/jsx-runtime";
import { createSignal, onSettled, ParentComponent } from "solid-js";
import { InputType } from "../../../constants/app";
import { attachMotionPress } from "../../../utils/motion";
import { SwitchContext } from "./context";

type SwitchProps = {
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
      <label ref={(el) => (labelEl = el)} class="relative inline-block w-10 h-6 cursor-pointer rounded">
        <input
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
