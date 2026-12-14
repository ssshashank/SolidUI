/**
 * Shared styling & scroll-to-first-error helper for form validation errors.
 */
export const FIELD_ERROR_CLASS = "mt-1 text-xs font-medium text-danger-subtle-text";

export const FORM_ERROR_SELECTOR = "[data-form-error]";

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Scrolls the first field error inside `root` into view and focuses its nearest control.
 */
export function scrollToFirstFormError(root: ParentNode): boolean {
  const error = root.querySelector<HTMLElement>(FORM_ERROR_SELECTOR);
  if (!error) return false;
  error.scrollIntoView({ behavior: "smooth", block: "center" });

  for (let node: HTMLElement | null = error.parentElement; node && node !== root; node = node.parentElement) {
    const control = node.querySelector<HTMLElement>(FOCUSABLE);
    if (control) {
      control.focus({ preventScroll: true });
      break;
    }
  }
  return true;
}

const LOOK_EVERY_MS = 120;
const LOOK_TIMES = 10;

/**
 * Listens for form submits on `doc` and scrolls to the first `[data-form-error]` when validation fails.
 */
export function installFormErrorScroll(doc: Document = document): () => void {
  const onSubmit = (event: Event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (scrollToFirstFormError(form) || tries >= LOOK_TIMES) clearInterval(timer);
    }, LOOK_EVERY_MS);
  };
  doc.addEventListener("submit", onSubmit, true);
  return () => doc.removeEventListener("submit", onSubmit, true);
}
