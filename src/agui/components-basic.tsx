import { For, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { Accordion, AccordionItem } from "../components/_common/accordion";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../components/_common/contextMenu";
import { Footer } from "../components/_common/footer";
import { Label } from "../components/_common/label";
import { Button, type ButtonSize, type ButtonVariant } from "../components/_common/button";
import { Copyable } from "../components/_common/copyable";
import { StatusDot, type ContainerStatusType } from "../components/_common/statusDot";
import { Card } from "../components/_common/card";
import { FileTree, type FileTreeNode } from "../components/_common/fileTree";
import { Popover, PopoverContent, PopoverTrigger } from "../components/_common/popover";
import { EmptyState } from "../components/_common/emptyState";
import { Image } from "../components/_common/image";
import { Pills, PillsLabel } from "../components/_common/pills";
import { Progress, type ProgressVariant } from "../components/_common/progress";
import { Spinner } from "../components/_common/spinner";
import Tooltip from "../components/_common/tooltip";
import { safeHref } from "./addresses";
import { str, rows, type Ctx } from "./components-shared";

const GAP = { sm: "gap-2", md: "gap-3", lg: "gap-5" } as Record<string, string>;
// full class names so Tailwind's scanner sees them
const COLS = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" } as Record<number, string>;
const HEADING = { 1: "text-xl", 2: "text-base", 3: "text-sm" } as Record<number, string>;

/** The plain components almost every page has. No library module loads with this file: the ones it draws with (Card, Button) load when a page has them. */
export const BASIC: Record<string, (c: Ctx) => JSX.Element> = {
  Column: (c) => <div class={["flex flex-col", GAP[c.p("gap")] ?? "gap-3"]}>{c.children}</div>,
  // layers: each child in its own wrapper, all in the same grid cell; the first fills it, the others are placed by align (agui-core.css).
  // The children come as `parts` (the host wraps each in display: contents, so CSS could not reach them otherwise).
  Stack: (c) => (
    <div class="agui-layers" data-align={typeof c.p("align") === "string" ? (c.p("align") as string) : "center"}>
      <For each={(c.parts ?? []) as unknown as JSX.Element[]}>{(part) => <div class="agui-layer">{part}</div>}</For>
    </div>
  ),
  Row: (c) => <div class={["flex flex-wrap items-center", GAP[c.p("gap")] ?? "gap-3"]}>{c.children}</div>,
  Grid: (c) => <div class={["grid", GAP[c.p("gap")] ?? "gap-3", COLS[c.p("columns")] ?? "sm:grid-cols-2"]}>{c.children}</div>,
  Card: (c) => (
    <Card style="p-4">
      <Show when={c.p("title")}>
        <h3 class="mb-1 text-sm font-semibold text-text-primary">{str(c.p("title"))}</h3>
      </Show>
      <Show when={c.p("subtitle")}>
        <p class="mb-3 text-xs text-text-secondary">{str(c.p("subtitle"))}</p>
      </Show>
      <div class="space-y-3">{c.children}</div>
    </Card>
  ),
  Heading: (c) => (
    <Dynamic component={`h${c.p("level") ?? 2}`} class={[HEADING[c.p("level") ?? 2], "font-semibold tracking-tight text-text-primary"]}>
      {str(c.p("text"))}
    </Dynamic>
  ),
  Text: (c) => <p class="text-xs leading-relaxed text-text-secondary">{str(c.p("text"))}</p>,
  Badge: (c) => (
    <Pills>
      <PillsLabel title={str(c.p("label"))} />
    </Pills>
  ),
  Divider: () => <hr class="border-border" />,
  Button: (c) => (
    <Button
      variant={(c.p("variant") ?? "primary") as ButtonVariant}
      size={(c.p("size") ?? "sm") as ButtonSize}
      disabled={c.p("disabled") === true}
      loading={c.p("loading") === true}
      onClick={() => c.emit("press")}
    >
      {str(c.p("label"))}
    </Button>
  ),
  Progress: (c) => (
    <div class="space-y-1">
      <Show when={c.p("label")}>
        <div class="flex items-center justify-between text-xs">
          <span class="text-text-secondary">{str(c.p("label"))}</span>
          <span class="font-mono text-text-primary">{Number(c.p("value") ?? 0)}%</span>
        </div>
      </Show>
      <Progress value={Number(c.p("value") ?? 0)} variant={(c.p("variant") ?? "primary") as ProgressVariant} indeterminate={c.p("indeterminate") === true} />
    </div>
  ),
  Accordion: (c) => (
    <Accordion>
      <AccordionItem title={str(c.p("title"))} open={c.p("open") === true}>
        {c.children}
      </AccordionItem>
    </Accordion>
  ),
  Image: (c) => (
    <Image src={str(c.p("src"))} alt={str(c.p("alt"))} caption={c.p("caption")} aspectRatio={c.p("aspectRatio") ?? "auto"} zoomable={c.p("zoomable") === true} />
  ),
  Spinner: (c) => <Spinner size={Number(c.p("size") ?? 16)} />,
  // catalog.ts documents this prop as 'message'; the component's real prop is 'description'
  EmptyState: (c) => <EmptyState title={str(c.p("title"))} description={c.p("message")} />,
  // Plain table: solidUI's `table` component is a TanStack-style store API, not columns/rows props.
  Table: (c) => {
    const cols = () => (c.p("columns") ?? []) as { key: string; label: string; align?: string }[];
    const rows = () => (c.p("rows") ?? []) as Record<string, unknown>[];
    return (
      <table class="w-full border-collapse text-xs text-text-primary">
        <Show when={c.p("caption")}>
          <caption class="mb-2 text-left text-sm font-semibold">{str(c.p("caption"))}</caption>
        </Show>
        <thead>
          <tr class="border-b border-border">
            <For each={cols()}>{(col) => <th class={["px-2 py-1.5 font-medium text-text-secondary", col.align === "right" ? "text-right" : "text-left"]}>{col.label}</th>}</For>
          </tr>
        </thead>
        <tbody>
          <For each={rows()}>
            {(row) => (
              <tr class="border-b border-border-subtle">
                <For each={cols()}>{(col) => <td class={["px-2 py-1.5", col.align === "right" ? "text-right" : "text-left"]}>{str(row[col.key])}</td>}</For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    );
  },
  Tooltip: (c) => (
    <Tooltip as="span" title={str(c.p("title"))} placement={c.p("placement") ?? "top"}>
      {c.children}
    </Tooltip>
  ),
  Label: (c) => (
    <Label for={str(c.p("for")) || undefined}>
      {str(c.p("text"))}
      <Show when={c.p("required") === true}>
        <span class="text-danger" aria-hidden="true">
          {" *"}
        </span>
      </Show>
    </Label>
  ),
  ContextMenu: (c) => (
    <ContextMenu>
      <ContextMenuTrigger>{c.children}</ContextMenuTrigger>
      <ContextMenuContent>
        <For each={rows(c.p("items"))}>
          {(it) => (
            <ContextMenuItem variant={it.destructive === true ? "destructive" : "default"} disabled={it.disabled === true} onSelect={() => c.emit("select", { id: str(it.id) })}>
              {str(it.label)}
            </ContextMenuItem>
          )}
        </For>
      </ContextMenuContent>
    </ContextMenu>
  ),
  Footer: (c) => (
    <Footer
      brand={c.p("brand") ? <span>{str(c.p("brand"))}</span> : undefined}
      tagline={c.p("tagline") == null ? undefined : str(c.p("tagline"))}
      statusLabel={c.p("statusLabel") == null ? undefined : str(c.p("statusLabel"))}
      columns={rows(c.p("columns")).map((col) => ({
        title: str(col.title),
        links: rows(col.links).map((l) => ({ label: str(l.label), href: safeHref(l.href) ?? "#" })),
      }))}
      bottomLeft={c.p("copyright") == null ? undefined : str(c.p("copyright"))}
    />
  ),
  Popover: (c) => (
    <Popover>
      <PopoverTrigger>{str(c.p("label"))}</PopoverTrigger>
      <PopoverContent>{c.children}</PopoverContent>
    </Popover>
  ),
  // solidUI's Breadcrumb reads the router; a document gives a plain list, so the kit draws it. Only safe links are made links.
  Breadcrumb: (c) => {
    const items = () => (Array.isArray(c.p("items")) ? (c.p("items") as { label?: unknown; href?: unknown }[]) : []);
    return (
      <nav aria-label="Breadcrumb">
        <ol class="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
          <For each={items()}>
            {(it, i) => (
              <li class="flex items-center gap-1.5">
                <Show when={i() > 0}>
                  <span aria-hidden="true">/</span>
                </Show>
                <Show when={safeHref(it.href) && i() < items().length - 1} fallback={<span aria-current={i() === items().length - 1 ? "page" : undefined} class={i() === items().length - 1 ? "text-text-primary" : ""}>{str(it.label)}</span>}>
                  <a href={safeHref(it.href)} class="hover:text-text-primary hover:underline">{str(it.label)}</a>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </nav>
    );
  },
  // The document gives a flat list (id, name, type, parent); FileTree wants nested nodes
  FileTree: (c) => {
    const nodes = () => {
      const flat = (Array.isArray(c.p("nodes")) ? c.p("nodes") : []) as { id: string; name: string; type: string; parent?: string; badge?: string }[];
      const byId = new Map<string, FileTreeNode>();
      for (const n of flat) byId.set(String(n.id), { id: String(n.id), name: str(n.name), type: n.type === "folder" ? "folder" : "file", badge: n.badge, children: n.type === "folder" ? [] : undefined });
      const top: FileTreeNode[] = [];
      for (const n of flat) {
        const me = byId.get(String(n.id))!;
        const parent = n.parent != null ? byId.get(String(n.parent)) : undefined;
        if (parent && parent.type === "folder" && parent !== me) parent.children!.push(me);
        else top.push(me);
      }
      return top;
    };
    return <FileTree nodes={nodes()} onSelect={(node) => c.emit("select", { id: node.id })} />;
  },
  StatusDot: (c) => (
    <span class="inline-flex items-center gap-2">
      <StatusDot status={str(c.p("status")) as ContainerStatusType} size={Number(c.p("size")) || 8} />
      <Show when={c.p("label")}>
        <span class="text-xs text-text-secondary">{str(c.p("label"))}</span>
      </Show>
    </span>
  ),
  Copyable: (c) => <Copyable value={str(c.p("value"))} display={c.p("display") == null ? undefined : str(c.p("display"))} showOnHover={false} iconPosition="end" />,
};
