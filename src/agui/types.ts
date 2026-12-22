/** Shape of a compiled AGUI artifact (output of `agui build`). Only what the renderer reads. */
export type Operand = string | number | boolean | { bind: string } | { fn: string; args: Operand[] };

export interface AguiAction {
  action: "state.set" | "state.update" | "nav.go" | "resource.refetch" | "list.append" | "list.remove" | "list.set" | "list.clear" | "set.add" | "set.remove" | "set.toggle" | "set.replace" | "set.clear" | "list.replace" | "mutation.run";
  target?: string;
  value?: Operand | Record<string, Operand>;
  /** list.remove / list.set: the item's position, or `where` (the first item whose fields all equal these values) */
  index?: Operand;
  where?: Record<string, Operand>;
  field?: string;
  op?: "inc" | "dec" | "toggle";
  by?: number;
  /** set.replace: where the text is split (default ",") */
  separator?: string;
  to?: string;
  resource?: string;
  /** mutation.run: which declared mutation to send */
  mutation?: string;
}

export interface AguiNode {
  key: string;
  kind: "component" | "element" | "text" | "each";
  name?: string;
  parent: number | null;
  props?: Record<string, Operand | unknown>;
  on?: Record<string, AguiAction[]>;
  text?: Operand;
  visible?: Operand;
}

/** A field or item type: a scalar, or a nested list or object (up to 4 levels), as the compiler checked it. */
export type AguiShape = "string" | "number" | "boolean" | { type: "array"; items: AguiShape } | { type?: "object"; fields: Record<string, AguiShape> };

export interface AguiArtifact {
  artifact_version: string;
  pins: { registry: Record<string, string> };
  state: Record<string, { type: "string" | "number" | "boolean" | "array" | "set" | "object"; initial?: unknown; fields?: Record<string, AguiShape>; items?: AguiShape }>;
  /** One HTTPS GET each; the answer lands in state (`into` + `path`, or `fields`: state -> path). `{state}` in the url is filled in. */
  resources?: Record<string, AguiResource>;
  /** A request a user event sends (mutation.run), with a method and a JSON body; `then` runs after a success. */
  mutations?: Record<string, AguiMutation>;
  nodes: AguiNode[];
  content_hash: string;
}

export interface AguiResource {
  url: string;
  into?: string;
  path?: string;
  fields?: Record<string, string>;
  loading?: string;
  error?: string;
  /** default true: fetched when the UI starts; false: only on resource.refetch */
  auto?: boolean;
  /** with `into` a list of rows: their key field; the answer is merged with what the user changed while it loaded */
  mergeBy?: string;
}

export interface AguiMutation {
  url: string;
  /** POST (default), PUT, PATCH or DELETE */
  method?: string;
  /** JSON key -> a state name (its value is sent), or {"literal": value} */
  body?: Record<string, string | { literal: unknown }>;
  into?: string;
  path?: string;
  fields?: Record<string, string>;
  loading?: string;
  error?: string;
  then?: AguiAction[];
}
