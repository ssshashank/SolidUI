import type { JSX } from "@solidjs/web/jsx-runtime";
import { BASIC } from "./components-basic";
import { CORE } from "./components-core";
import { EXTRA } from "./components-extra";
import { FORMS } from "./components-forms";
import { LANDING } from "./components-landing";
import { OVERLAYS } from "./components-overlays";
import type { Ctx } from "./components-shared";

// The hand-written components live in several files, so the AGUI kit bundle can load each file only when a page needs one of its components.
export * from "./components-shared";
export type { AguiAction } from "./types";

/** Components named in registry/solidui that this kit does not implement yet (see Unsupported in AguiRenderer). */
export const NOT_IMPLEMENTED: string[] = [];

/** Every hand-written component; a later file wins over an earlier one for the same name. */
export const HAND_WRITTEN: Record<string, (c: Ctx) => JSX.Element> = { ...BASIC, ...FORMS, ...OVERLAYS, ...CORE, ...EXTRA, ...LANDING };
