import manifest from "../../public/luna/manifest.json";
import { HAND_WRITTEN } from "./components";
import { buildMappedKit } from "./mapped";

/**
 * The kit the Luna renderer and host use: every component the manifest's mapping table can describe is drawn by the generic adapter
 * (mapped.tsx), and the components that need real code (compound parts, drawn by the kit itself, `adapter: "custom"`) are the
 * hand-written ones in components.tsx. Where both exist, the hand-written one wins, so nothing that works today changes.
 */
const generic = buildMappedKit(manifest as never);
export const LUNA_COMPONENTS = { ...generic.kit, ...HAND_WRITTEN };
/** Manifest components with neither: a document can use them, nothing draws them yet. */
export const UNDRAWN = Object.keys(manifest.components).filter((n) => !(n in LUNA_COMPONENTS));
