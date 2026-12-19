import manifest from "../../public/agui/manifest.json";
import { HAND_WRITTEN } from "./components";
import { buildMappedKit } from "./mapped";

/**
 * The kit the AGUI renderer and host use: every component the manifest's mapping table can describe is drawn by the generic adapter
 * (mapped.tsx), and the components that need real code (compound parts, drawn by the kit itself, `adapter: "custom"`) are the
 * hand-written ones in components.tsx. Where both exist, the hand-written one wins, so nothing that works today changes.
 */
const generic = buildMappedKit(manifest as never);
export const AGUI_COMPONENTS = { ...generic.kit, ...HAND_WRITTEN };
/** Manifest components with neither: a document can use them, nothing draws them yet. */
// a composite (it has a template) is expanded by the compiler into other components, so the kit never draws it itself
export const UNDRAWN = Object.entries(manifest.components as Record<string, { template?: unknown }>).filter(([n, c]) => !c.template && !(n in AGUI_COMPONENTS)).map(([n]) => n);
