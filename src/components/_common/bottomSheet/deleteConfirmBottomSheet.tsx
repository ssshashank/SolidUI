import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { WithLoader } from "../../_hocs/loader/withLoader";
import { Button } from "../button";
import { BottomSheet } from "./index";

export type DeleteConfirmBottomSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string | JSX.Element;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
};

/**
 * Reusable danger confirmation bottom sheet built on BottomSheet, Button, and WithLoader.
 */
export function DeleteConfirmBottomSheet(props: DeleteConfirmBottomSheetProps) {
  return (
    <BottomSheet.Root open={props.open} onOpenChange={props.onOpenChange}>
      <BottomSheet.Group>
        <BottomSheet.Body style="p-5 rounded-xl">
          <div class="flex items-start gap-3">
            <div class="shrink-0 rounded-md border border-danger-subtle-border bg-danger-subtle-bg p-2 text-danger-subtle-text">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="text-sm font-semibold text-danger-subtle-text">{props.title}</h3>
              <Show when={typeof props.body === "string"} fallback={<div class="mt-1">{props.body}</div>}>
                <p class="mt-1 text-xs leading-relaxed text-text-secondary">{props.body as string}</p>
              </Show>
              <div class="mt-4 flex flex-wrap items-center gap-2">
                <Button variant="danger" size="sm" onClick={() => props.onConfirm()}>
                  <WithLoader showLoader={props.isLoading}>
                    <span>{props.confirmLabel ?? "Delete"}</span>
                  </WithLoader>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => props.onOpenChange(false)}>
                  <span>{props.cancelLabel ?? "Cancel"}</span>
                </Button>
              </div>
            </div>
          </div>
        </BottomSheet.Body>
      </BottomSheet.Group>
    </BottomSheet.Root>
  );
}
