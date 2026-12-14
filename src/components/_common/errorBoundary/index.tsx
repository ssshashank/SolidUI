import { Errored } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { Button } from "../button";

type AppErrorBoundaryProps = {
  children: JSX.Element;
  title?: string;
  fallbackMessage?: string;
};

function readErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}

/**
 * Render-tree safety boundary backed by Solid 2 `<Errored>` with retry and reload actions.
 */
function AppErrorBoundary(props: AppErrorBoundaryProps) {
  return (
    <Errored
      fallback={(error, reset) => {
        const message = readErrorMessage(
          error(),
          props.fallbackMessage ?? "Something went wrong while showing this section."
        );
        return (
          <div
            role="alert"
            class="flex w-full flex-col items-center justify-center gap-3 rounded-lg border border-danger-subtle-border bg-danger-subtle-bg/50 p-6 text-center"
          >
            <p class="text-sm font-semibold text-text-primary">
              {props.title ?? "Something went wrong"}
            </p>
            <p class="max-w-md text-xs text-danger-subtle-text">{message}</p>
            <div class="flex items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => reset()}>
                Try again
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => !isServer && window.location.reload()}
              >
                Reload page
              </Button>
            </div>
          </div>
        );
      }}
    >
      {props.children}
    </Errored>
  );
}

export { AppErrorBoundary };
export type { AppErrorBoundaryProps };
