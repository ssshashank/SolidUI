import manifest from "../../public/agui/manifest.json";
import gallery from "../agui/gallery.json";

/** What the docs know about each component: the manifest entry plus the example the gallery compiled for it. */
export interface PropInfo { type?: string; enum?: unknown[]; default?: unknown; required?: boolean; description?: string }
export interface ComponentDoc {
  name: string;
  group: string;
  about: string;
  semantics: string;
  props: Record<string, PropInfo>;
  events: Record<string, { payload?: Record<string, unknown>; description?: string }>;
  children: string;
  code: string;
}

interface GalleryItem { name: string; group: string; about: string; code: string }
const items = gallery.items as GalleryItem[];
const comps = (manifest as unknown as { components: Record<string, { semantics?: string; props?: Record<string, PropInfo>; events?: ComponentDoc["events"]; children?: { allow?: string | string[] } }> }).components;

export const REGISTRY_ID = `${(manifest as { id: string }).id}@${(manifest as { version: string }).version}`;

export const COMPONENT_DOCS: ComponentDoc[] = items.map((i) => {
  const c = comps[i.name] ?? {};
  const allow = c.children?.allow;
  return {
    name: i.name,
    group: i.group,
    about: i.about,
    semantics: c.semantics ?? i.about,
    props: c.props ?? {},
    events: c.events ?? {},
    children: allow === "none" || allow === undefined ? "none" : allow === "any" ? "any components" : Array.isArray(allow) ? allow.join(", ") : String(allow),
    code: i.code,
  };
});

export const COMPONENT_GROUPS: string[] = (gallery as { groups: string[] }).groups;
export const findComponent = (name: string) => COMPONENT_DOCS.find((c) => c.name.toLowerCase() === name.toLowerCase());
