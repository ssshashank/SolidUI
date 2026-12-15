import { For, Match, Show, Switch } from "solid-js";
import { _CN } from "../../../utils/cn";
import { Accordion, AccordionItem } from "../accordion";
import { Button, type ButtonSize, type ButtonVariant } from "../button";
import { Canvas, type CanvasEdge, type CanvasNode, type CanvasStroke } from "../canvas";
import { Card } from "../card";
import { Input } from "../inputField";
import { Pills, PillsLabel } from "../pills";
import { Progress, type ProgressVariant } from "../progress";
import SwitchControl from "../switch";

export interface JsonUiNode {
  type: string;
  props?: Record<string, unknown>;
  children?: (JsonUiNode | string)[] | string;
}

export interface JsonTreeRendererProps {
  tree: JsonUiNode | JsonUiNode[];
  onAction?: (action: string, node: JsonUiNode) => void;
  class?: string;
}

function renderChildren(
  children: JsonUiNode["children"],
  onAction?: (action: string, node: JsonUiNode) => void
) {
  if (children === undefined || children === null) return null;
  if (typeof children === "string") return children;
  if (!Array.isArray(children)) return null;
  return (
    <For each={children}>
      {(child) =>
        typeof child === "string" ? (
          <>{child}</>
        ) : (
          <JsonNodeView node={child} onAction={onAction} />
        )
      }
    </For>
  );
}

function strProp(p: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const val = p?.[key];
  return typeof val === "string" ? val : fallback;
}

function numProp(p: Record<string, unknown> | undefined, key: string, fallback: number): number {
  const val = p?.[key];
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function boolProp(p: Record<string, unknown> | undefined, key: string, fallback: boolean): boolean {
  const val = p?.[key];
  return typeof val === "boolean" ? val : fallback;
}

function JsonNodeView(props: {
  node: JsonUiNode;
  onAction?: (action: string, node: JsonUiNode) => void;
}) {
  const nodeType = () => props.node.type;
  const p = () => props.node.props;

  return (
    <Switch
      fallback={
        <div class="rounded-lg border border-dashed border-border bg-bg-surface-2/40 p-3 text-xs text-text-secondary">
          <span class="font-mono text-[11px] text-warning-subtle-text">
            Unknown node &lt;{nodeType()} /&gt;
          </span>
          <Show when={props.node.children}>
            <div class="mt-2">{renderChildren(props.node.children, props.onAction)}</div>
          </Show>
        </div>
      }
    >
      <Match when={nodeType() === "Card"}>
        <Card style={_CN("p-4", strProp(p(), "class"))}>
          <Show when={strProp(p(), "title")}>
            <h3 class="mb-1 text-sm font-semibold text-text-primary">{strProp(p(), "title")}</h3>
          </Show>
          <Show when={strProp(p(), "subtitle")}>
            <p class="mb-3 text-xs text-text-secondary">{strProp(p(), "subtitle")}</p>
          </Show>
          <div class="space-y-3">{renderChildren(props.node.children, props.onAction)}</div>
        </Card>
      </Match>

      <Match when={nodeType() === "Stack"}>
        <div class={_CN("flex flex-col gap-3", strProp(p(), "class"))}>
          {renderChildren(props.node.children, props.onAction)}
        </div>
      </Match>

      <Match when={nodeType() === "Row"}>
        <div class={_CN("flex flex-wrap items-center gap-2.5", strProp(p(), "class"))}>
          {renderChildren(props.node.children, props.onAction)}
        </div>
      </Match>

      <Match when={nodeType() === "Grid"}>
        <div class={_CN("grid gap-3 sm:grid-cols-2", strProp(p(), "class"))}>
          {renderChildren(props.node.children, props.onAction)}
        </div>
      </Match>

      <Match when={nodeType() === "Heading"}>
        <h2 class={_CN("text-base font-semibold tracking-tight text-text-primary", strProp(p(), "class"))}>
          {strProp(p(), "text") || renderChildren(props.node.children, props.onAction)}
        </h2>
      </Match>

      <Match when={nodeType() === "Text"}>
        <p class={_CN("text-xs leading-relaxed text-text-secondary", strProp(p(), "class"))}>
          {strProp(p(), "text") || renderChildren(props.node.children, props.onAction)}
        </p>
      </Match>

      <Match when={nodeType() === "Badge"}>
        <Pills style={strProp(p(), "class")}>
          <PillsLabel
            title={
              strProp(p(), "label") ||
              (typeof props.node.children === "string" ? props.node.children : "Badge")
            }
          />
        </Pills>
      </Match>

      <Match when={nodeType() === "Button"}>
        <Button
          variant={(strProp(p(), "variant", "primary") as ButtonVariant) || "primary"}
          size={(strProp(p(), "size", "sm") as ButtonSize) || "sm"}
          disabled={boolProp(p(), "disabled", false)}
          class={strProp(p(), "class")}
          onClick={() =>
            props.onAction?.(
              strProp(p(), "action") || strProp(p(), "label") || "button:click",
              props.node
            )
          }
        >
          {strProp(p(), "label") || renderChildren(props.node.children, props.onAction) || "Button"}
        </Button>
      </Match>

      <Match when={nodeType() === "Input"}>
        <div class={_CN("flex flex-col gap-1", strProp(p(), "class"))}>
          <Show when={strProp(p(), "label")}>
            <Input.Label>{strProp(p(), "label")}</Input.Label>
          </Show>
          <Input.Field
            type={strProp(p(), "inputType", "text")}
            placeholder={strProp(p(), "placeholder", "Enter value...")}
            value={strProp(p(), "value")}
            onInput={(e) =>
              props.onAction?.(`input:${strProp(p(), "name", "field")}=${e.currentTarget.value}`, props.node)
            }
          />
        </div>
      </Match>

      <Match when={nodeType() === "Progress"}>
        <div class={_CN("space-y-1", strProp(p(), "class"))}>
          <Show when={strProp(p(), "label")}>
            <div class="flex items-center justify-between text-xs">
              <span class="text-text-secondary">{strProp(p(), "label")}</span>
              <span class="font-mono text-text-primary">{numProp(p(), "value", 50)}%</span>
            </div>
          </Show>
          <Progress
            value={numProp(p(), "value", 50)}
            variant={(strProp(p(), "variant", "primary") as ProgressVariant) || "primary"}
          />
        </div>
      </Match>

      <Match when={nodeType() === "Switch"}>
        <div class={_CN("flex items-center justify-between gap-3", strProp(p(), "class"))}>
          <span class="text-xs font-medium text-text-primary">
            {strProp(p(), "label", "Toggle")}
          </span>
          <SwitchControl
            defaultChecked={boolProp(p(), "checked", false)}
            onCheckedChange={(next) =>
              props.onAction?.(`switch:${strProp(p(), "label", "toggle")}=${next}`, props.node)
            }
          />
        </div>
      </Match>

      <Match when={nodeType() === "Accordion"}>
        <Accordion class={strProp(p(), "class")}>
          <AccordionItem title={strProp(p(), "title", "Details")} open={boolProp(p(), "open", false)}>
            {renderChildren(props.node.children, props.onAction)}
          </AccordionItem>
        </Accordion>
      </Match>

      <Match when={nodeType() === "Canvas"}>
        <Canvas
          height={numProp(p(), "height", 280)}
          initialNodes={p()?.nodes as CanvasNode[] | undefined}
          initialEdges={p()?.edges as CanvasEdge[] | undefined}
          initialStrokes={p()?.strokes as CanvasStroke[] | undefined}
          showGrid={boolProp(p(), "showGrid", true)}
          snapToGrid={boolProp(p(), "snapToGrid", true)}
        />
      </Match>
    </Switch>
  );
}

/**
 * Renders a declarative JSON UI tree into live SolidUI components.
 */
export function JsonTreeRenderer(props: JsonTreeRendererProps) {
  const nodes = () => (Array.isArray(props.tree) ? props.tree : [props.tree]);

  return (
    <div class={_CN("space-y-3", props.class)}>
      <For each={nodes()}>
        {(node) => <JsonNodeView node={node} onAction={props.onAction} />}
      </For>
    </div>
  );
}
