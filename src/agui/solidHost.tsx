import "./agui-core.css";
import "./agui-classes.css";
import { AGUI_COMPONENTS } from "./kit";
import { adapt } from "./solidAdapt";

/** Every component of the kit, adapted for the Rust runtime's host (see solidAdapt.tsx). The AGUI kit bundle loads them one by one instead: kit-lazy.ts. */
export const solidKit = Object.fromEntries(Object.entries(AGUI_COMPONENTS).map(([name, impl]) => [name, adapt(impl)]));
