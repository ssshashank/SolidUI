import { createEffect, createMemo, createSignal, Repeat, Show } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { _CN } from "../../../utils/cn";

export interface OTPInputProps {
  /** Number of OTP cells (defaults to 6). */
  length?: number;
  /** Initial OTP code (e.g. "123"). */
  initialValue?: string;
  /** Card heading (defaults to "Verification Code"). */
  title?: string;
  /** Subtitle below heading. */
  description?: string;
  /** Primary button label (defaults to "Verify Account"). */
  submitLabel?: string;
  /** Allowed input type ("numeric" | "alphanumeric"). */
  mode?: "numeric" | "alphanumeric";
  /** Mask characters like a password field. */
  masked?: boolean;
  /** Error message shown below the OTP slots. */
  error?: string;
  /** Disable all inputs and submit button. */
  disabled?: boolean;
  /** Called on every digit change with the joined string. */
  onChange?: (code: string) => void;
  /** Called automatically when all cells are filled. */
  onComplete?: (code: string) => void;
  /** Called when clicking the Verify button. */
  onVerify?: (code: string) => void;
  /** Optional class override on the outer card. */
  class?: string;
}

export function OTPInput(props: OTPInputProps): JSX.Element {
  const length = createMemo(() => Math.max(2, props.length ?? 6));
  const inputRefs: (HTMLInputElement | undefined)[] = [];

  const buildCells = (raw: string, len: number): string[] => {
    const chars = raw.slice(0, len).split("");
    return Array.from({ length: len }, (_, i) => chars[i] ?? "");
  };

  const [cells, setCells] = createSignal<string[]>([]);
  const [focusedIndex, setFocusedIndex] = createSignal<number | null>(null);
  const [localError, setLocalError] = createSignal<string | null>(null);

  createEffect(
    () => [props.initialValue, length()] as const,
    ([init, len]) => {
      if (init !== undefined) {
        setCells(buildCells(init, len));
      } else {
        setCells((prev) => buildCells(prev.join(""), len));
      }
    }
  );

  const code = createMemo(() => cells().join(""));
  const isComplete = createMemo(() => cells().every((c) => c.length === 1));
  const activeError = createMemo(() => props.error ?? localError());

  const sanitizeChar = (ch: string): string => {
    if ((props.mode ?? "numeric") === "numeric") {
      return ch.replace(/\D/g, "");
    }
    return ch.replace(/[^a-zA-Z0-9]/g, "");
  };

  const updateCells = (fn: (prev: string[]) => string[]) => {
    setLocalError(null);
    setCells((prev) => {
      const next = fn(prev);
      const joined = next.join("");
      props.onChange?.(joined);
      if (next.length === length() && next.every((c) => c.length === 1)) {
        props.onComplete?.(joined);
      }
      return next;
    });
  };

  const focusCell = (idx: number) => {
    const clamped = Math.max(0, Math.min(length() - 1, idx));
    inputRefs[clamped]?.focus();
    inputRefs[clamped]?.select();
  };

  const handleInput = (idx: number, raw: string) => {
    if (props.disabled) return;
    const cleaned = sanitizeChar(raw);
    if (!cleaned) {
      updateCells((prev) => {
        const next = [...prev];
        next[idx] = "";
        return next;
      });
      return;
    }

    // Handle multi-char input (e.g. mobile SMS autofill or paste)
    if (cleaned.length > 1) {
      updateCells((prev) => {
        const next = [...prev];
        for (let i = 0; i < cleaned.length && idx + i < length(); i++) {
          next[idx + i] = cleaned[i];
        }
        return next;
      });
      focusCell(Math.min(length() - 1, idx + cleaned.length));
      return;
    }

    updateCells((prev) => {
      const next = [...prev];
      next[idx] = cleaned[0];
      return next;
    });
    if (idx < length() - 1) {
      focusCell(idx + 1);
    }
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent) => {
    if (props.disabled) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      let movePrev = false;
      updateCells((prev) => {
        const next = [...prev];
        if (next[idx]) {
          next[idx] = "";
        } else if (idx > 0) {
          next[idx - 1] = "";
          movePrev = true;
        }
        return next;
      });
      if (movePrev) focusCell(idx - 1);
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      focusCell(idx - 1);
    } else if (e.key === "ArrowRight" && idx < length() - 1) {
      e.preventDefault();
      focusCell(idx + 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleVerify();
    }
  };

  const handlePaste = (idx: number, e: ClipboardEvent) => {
    if (props.disabled) return;
    e.preventDefault();
    const pasted = sanitizeChar(e.clipboardData?.getData("text") ?? "");
    if (!pasted) return;
    updateCells((prev) => {
      const next = [...prev];
      for (let i = 0; i < pasted.length && idx + i < length(); i++) {
        next[idx + i] = pasted[i];
      }
      return next;
    });
    focusCell(Math.min(length() - 1, idx + pasted.length));
  };

  const handleVerify = () => {
    if (props.disabled) return;
    if (!isComplete()) {
      setLocalError(`Please enter all ${length()} digits.`);
      const firstEmpty = cells().findIndex((c) => !c);
      if (firstEmpty >= 0) focusCell(firstEmpty);
      return;
    }
    setLocalError(null);
    props.onVerify?.(code());
  };

  return (
    <div
      role="region"
      aria-label={props.title ?? "Verification Code"}
      class={_CN(
        "w-full max-w-md rounded-2xl border border-border bg-bg-surface p-7 text-center text-text-primary shadow-sm",
        props.class
      )}
    >
      <h2 class="text-xl font-bold tracking-tight text-text-primary">
        {props.title ?? "Verification Code"}
      </h2>
      <p class="mt-1.5 text-xs text-text-secondary">
        {props.description ?? `We sent a ${length()}-digit code to your device.`}
      </p>

      {/* Digit Slots */}
      <div
        role="group"
        aria-label="One-time password digits"
        class="mt-6 flex items-center justify-center gap-2.5"
      >
        <Repeat count={length()}>
          {(idx) => {
            const isFocused = () => focusedIndex() === idx;
            return (
              <input
                ref={(el) => {
                  inputRefs[idx] = el;
                }}
                type={props.masked ? "password" : "text"}
                inputMode={(props.mode ?? "numeric") === "numeric" ? "numeric" : "text"}
                autocomplete="one-time-code"
                maxLength={length()}
                disabled={props.disabled}
                aria-label={`Digit ${idx + 1}`}
                value={cells()[idx] ?? ""}
                onFocus={() => setFocusedIndex(idx)}
                onBlur={() => setFocusedIndex((curr) => (curr === idx ? null : curr))}
                onInput={(e) => handleInput(idx, e.currentTarget.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={(e) => handlePaste(idx, e)}
                class={[
                  "h-12 w-11 rounded-xl border bg-bg-surface text-center font-mono text-base font-semibold text-text-primary shadow-2xs transition-all focus:outline-none disabled:opacity-50",
                  isFocused()
                    ? "border-blue-500 ring-3 ring-blue-500/20"
                    : "border-border hover:border-border-strong",
                ]}
              />
            );
          }}
        </Repeat>
      </div>

      <Show when={activeError()}>
        {(msg) => (
          <p role="alert" class="mt-3 text-xs font-medium text-red-500">
            {msg()}
          </p>
        )}
      </Show>

      <button
        type="button"
        disabled={props.disabled}
        onClick={handleVerify}
        class="mt-6 w-full rounded-xl bg-text-primary py-3 text-sm font-semibold text-bg-base hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
      >
        {props.submitLabel ?? "Verify Account"}
      </button>
    </div>
  );
}

export default OTPInput;
