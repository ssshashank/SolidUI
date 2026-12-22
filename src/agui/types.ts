/** Shape of a compiled AGUI artifact (output of `agui build`). Only what the renderer reads. */
export type Operand = string | number | boolean | { bind: string } | { fn: string; args: Operand[] };

export interface AguiAction {
  action: "state.set" | "state.update" | "nav.go" | "resource.refetch" | "list.append" | "list.remove" | "list.set" | "list.clear" | "set.add" | "set.remove" | "set.toggle" | "set.replace" | "set.clear" | "list.replace";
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
}

export interface AguiNode {
  key: string;
  kind: "component" | "element" | "text";
  name?: string;
  parent: number | null;
  props?: Record<string, Operand | unknown>;
  on?: Record<string, AguiAction[]>;
  text?: Operand;
  visible?: Operand;
}

export interface AguiArtifact {
  artifact_version: string;
  pins: { registry: Record<string, string> };
  state: Record<string, { type: "string" | "number" | "boolean" | "array" | "set" | "object"; initial?: unknown; fields?: Record<string, "string" | "number" | "boolean">; items?: "string" | "number" | "boolean" | { fields: Record<string, "string" | "number" | "boolean"> } }>;
  nodes: AguiNode[];
  content_hash: string;
}
