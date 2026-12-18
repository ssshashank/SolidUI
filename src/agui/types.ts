/** Shape of a compiled AGUI artifact (output of `agui build`). Only what the renderer reads. */
export type Operand = string | number | boolean | { bind: string } | { fn: string; args: Operand[] };

export interface AguiAction {
  action: "state.set" | "state.update" | "nav.go" | "resource.refetch";
  target?: string;
  value?: Operand;
  op?: "inc" | "dec" | "toggle";
  by?: number;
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
  state: Record<string, { type: "string" | "number" | "boolean"; initial?: unknown }>;
  nodes: AguiNode[];
  content_hash: string;
}
