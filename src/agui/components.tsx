import type { JSX } from "@solidjs/web/jsx-runtime";
import { CORE, type Ctx } from "./components-core";
import { EXTRA } from "./components-extra";
import { LANDING } from "./components-landing";

// The hand-written components live in three files, so the AGUI kit bundle can load each file only when a page needs one of its components.
export * from "./components-core";

/** Every hand-written component; a later file wins over an earlier one for the same name. */
export const HAND_WRITTEN: Record<string, (c: Ctx) => JSX.Element> = { ...CORE, ...EXTRA, ...LANDING };
