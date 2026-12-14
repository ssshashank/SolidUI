import { createSignal } from "solid-js";
import { addSooner } from "../components/_common/sooner/store";
import { copyToClipboard } from "../utils/clipboard";

export type ClipboardOptions = {
  showToast?: boolean;
  toastDuration?: number;
  toastMessage?: string | ((copiedText: string) => string);
};

function formatDefaultCopyToast(text: string): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (!singleLine || singleLine.length > 44) return "Copied to clipboard";
  return `Copied "${singleLine}"`;
}

/**
 * Generic reactive copy-to-clipboard hook.
 * Shows a Sooner confirmation toast on successful copy unless `options.showToast === false`.
 * @param timeout Duration in ms to keep the copied status active (default: 2000ms).
 *
 **/
export function createClipboard(timeout = 2000, options?: ClipboardOptions) {
  const [copiedKey, setCopiedKey] = createSignal<string | boolean>(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const copy = async (
    textToCopy?: string,
    key?: string,
    toastMessage?: string
  ): Promise<boolean> => {
    if (!textToCopy) return false;
    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      if (timer) clearTimeout(timer);
      setCopiedKey(key ?? textToCopy);
      timer = setTimeout(() => {
        setCopiedKey(false);
      }, timeout);

      if (options?.showToast !== false) {
        const configured =
          toastMessage ??
          (typeof options?.toastMessage === "function"
            ? options.toastMessage(textToCopy)
            : options?.toastMessage) ??
          formatDefaultCopyToast(textToCopy);
        addSooner({
          content: configured,
          variant: "success",
          duration: options?.toastDuration ?? 2200,
        });
      }
    } else if (options?.showToast !== false) {
      addSooner({
        content: "Failed to copy to clipboard",
        variant: "error",
        duration: 2400,
      });
    }
    return ok;
  };

  const isCopied = (key?: string) => {
    const val = copiedKey();
    if (key === undefined) return Boolean(val);
    return val === key;
  };

  const copied = () => Boolean(copiedKey());

  return {
    copy,
    copied,
    isCopied,
  };
}
