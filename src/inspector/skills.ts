import componentsSkillRaw from "../../skills/solidui-components/SKILL.md?raw";
import formischSkillRaw from "../../skills/solidui-formisch/SKILL.md?raw";
import interfaceSkillRaw from "../../skills/solidui-interface/SKILL.md?raw";
import mcpSkillRaw from "../../skills/solidui-mcp/SKILL.md?raw";
import motionSkillRaw from "../../skills/solidui-motion/SKILL.md?raw";
import performanceSkillRaw from "../../skills/solidui-performance/SKILL.md?raw";
import pwaSkillRaw from "../../skills/solidui-pwa/SKILL.md?raw";
import reactivitySkillRaw from "../../skills/solidui-reactivity/SKILL.md?raw";
import responsiveSkillRaw from "../../skills/solidui-responsive/SKILL.md?raw";
import speedLabSkillRaw from "../../skills/solidui-speed-lab/SKILL.md?raw";
import testingSkillRaw from "../../skills/solidui-testing/SKILL.md?raw";
import themeSkillRaw from "../../skills/solidui-theme/SKILL.md?raw";
import typographySkillRaw from "../../skills/solidui-typography/SKILL.md?raw";
import valibotSkillRaw from "../../skills/solidui-valibot/SKILL.md?raw";
import wasmSkillRaw from "../../skills/solidui-wasm/SKILL.md?raw";
import realtimeSkillRaw from "../../skills/solidui-realtime/SKILL.md?raw";
import canvasSkillRaw from "../../skills/solidui-canvas/SKILL.md?raw";
import designThinkingSkillRaw from "../../skills/solidui-design-thinking/SKILL.md?raw";
import jsonUiSkillRaw from "../../skills/solidui-json-ui/SKILL.md?raw";
import lunaSkillRaw from "../../skills/luna/SKILL.md?raw";
import hydrationSkillRaw from "../../skills/solidui-hydration/SKILL.md?raw";
import migrationSkillRaw from "../../skills/solidui-migration/SKILL.md?raw";
import a11ySkillRaw from "../../skills/solidui-a11y/SKILL.md?raw";
import webgpuSkillRaw from "../../skills/solidui-webgpu/SKILL.md?raw";
import designPatternsSkillRaw from "../../skills/solidui-design-patterns/SKILL.md?raw";
import browserVerifySkillRaw from "../../skills/solidui-browser-verify/SKILL.md?raw";

export interface SkillEntry {
  slug: string;
  name: string;
  title: string;
  category:
    | "Core UI"
    | "Design System"
    | "Motion"
    | "Quality & Testing"
    | "State & Hooks"
    | "Typography"
    | "Interface Craft"
    | "MCP"
    | "Responsiveness"
    | "Performance"
    | "PWA"
    | "Speed Lab"
    | "Forms"
    | "Validation"
    | "WebAssembly"
    | "Canvas"
    | "Migration"
    | "Accessibility"
    | "WebGPU";
  description: string;
  filePath: string;
  rawMarkdown: string;
  bodyMarkdown: string;
}

function parseFrontmatter(raw: string): {
  name?: string;
  description?: string;
  body: string;
  title: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { body: raw.trim(), title: "Skill" };
  }
  const fm = match[1];
  const body = match[2].trim();
  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  const descMatch = fm.match(/^description:\s*(.+)$/m);
  const h1Match = body.match(/^#\s+(.+)$/m);
  return {
    name: nameMatch?.[1]?.trim(),
    description: descMatch?.[1]?.trim(),
    body,
    title: h1Match?.[1]?.trim() ?? nameMatch?.[1]?.trim() ?? "Skill",
  };
}

function buildEntry(
  slug: string,
  category: SkillEntry["category"],
  rawMarkdown: string
): SkillEntry {
  const parsed = parseFrontmatter(rawMarkdown);
  return {
    slug,
    name: parsed.name ?? slug,
    title: parsed.title,
    category,
    description: parsed.description ?? "",
    filePath: `skills/${slug}/SKILL.md`,
    rawMarkdown,
    bodyMarkdown: parsed.body,
  };
}

export const SKILLS_CATALOG: SkillEntry[] = [
  buildEntry("solidui-components", "Core UI", componentsSkillRaw),
  buildEntry("solidui-formisch", "Forms", formischSkillRaw),
  buildEntry("solidui-valibot", "Validation", valibotSkillRaw),
  buildEntry("solidui-theme", "Design System", themeSkillRaw),
  buildEntry("solidui-typography", "Typography", typographySkillRaw),
  buildEntry("solidui-interface", "Interface Craft", interfaceSkillRaw),
  buildEntry("solidui-mcp", "MCP", mcpSkillRaw),
  buildEntry("solidui-responsive", "Responsiveness", responsiveSkillRaw),
  buildEntry("solidui-motion", "Motion", motionSkillRaw),
  buildEntry("solidui-performance", "Performance", performanceSkillRaw),
  buildEntry("solidui-pwa", "PWA", pwaSkillRaw),
  buildEntry("solidui-speed-lab", "Speed Lab", speedLabSkillRaw),
  buildEntry("solidui-testing", "Quality & Testing", testingSkillRaw),
  buildEntry("solidui-reactivity", "State & Hooks", reactivitySkillRaw),
  buildEntry("solidui-wasm", "WebAssembly", wasmSkillRaw),
  buildEntry("solidui-realtime", "State & Hooks", realtimeSkillRaw),
  buildEntry("solidui-canvas", "Canvas", canvasSkillRaw),
  buildEntry("solidui-design-thinking", "Interface Craft", designThinkingSkillRaw),
  buildEntry("solidui-json-ui", "Core UI", jsonUiSkillRaw),
  buildEntry("luna", "Core UI", lunaSkillRaw),
  buildEntry("solidui-hydration", "State & Hooks", hydrationSkillRaw),
  buildEntry("solidui-migration", "Migration", migrationSkillRaw),
  buildEntry("solidui-a11y", "Accessibility", a11ySkillRaw),
  buildEntry("solidui-webgpu", "WebGPU", webgpuSkillRaw),
  buildEntry("solidui-design-patterns", "Interface Craft", designPatternsSkillRaw),
  buildEntry("solidui-browser-verify", "Quality & Testing", browserVerifySkillRaw),
];

const CATEGORY_BADGE_CLASSES: Record<SkillEntry["category"], string> = {
  "Core UI":
    "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300",
  "Design System":
    "border-secondary-subtle-border bg-secondary-subtle-bg text-secondary-500 dark:text-secondary-300",
  Typography:
    "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text",
  "Interface Craft":
    "border-pending-subtle-border bg-pending-subtle-bg text-pending-subtle-text",
  MCP:
    "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300",
  Responsiveness:
    "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text",
  Motion:
    "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
  Performance:
    "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text",
  PWA:
    "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300",
  "Speed Lab":
    "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text",
  Forms:
    "border-primary-subtle-border bg-primary-subtle-bg text-primary-600 dark:text-primary-300",
  Validation:
    "border-warning-subtle-border bg-warning-subtle-bg text-warning-subtle-text",
  "Quality & Testing":
    "border-danger-subtle-border bg-danger-subtle-bg text-danger-subtle-text",
  "State & Hooks":
    "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text",
  WebAssembly:
    "border-pending-subtle-border bg-pending-subtle-bg text-pending-subtle-text",
  Canvas:
    "border-success-subtle-border bg-success-subtle-bg text-success-subtle-text",
  Migration:
    "border-secondary-subtle-border bg-secondary-subtle-bg text-secondary-500 dark:text-secondary-300",
  Accessibility:
    "border-info-subtle-border bg-info-subtle-bg text-info-subtle-text",
  WebGPU:
    "border-pending-subtle-border bg-pending-subtle-bg text-pending-subtle-text",
};

const CATEGORY_DOT_CLASSES: Record<SkillEntry["category"], string> = {
  "Core UI": "bg-primary-500",
  "Design System": "bg-secondary-500",
  Typography: "bg-info-500",
  "Interface Craft": "bg-pending-500",
  MCP: "bg-primary-500",
  Responsiveness: "bg-success-500",
  Motion: "bg-warning-500",
  Performance: "bg-success-500",
  PWA: "bg-primary-500",
  "Speed Lab": "bg-info-500",
  Forms: "bg-primary-500",
  Validation: "bg-warning-500",
  "Quality & Testing": "bg-danger-500",
  "State & Hooks": "bg-info-500",
  WebAssembly: "bg-pending-500",
  Canvas: "bg-success-500",
  Migration: "bg-secondary-500",
  Accessibility: "bg-info-500",
  WebGPU: "bg-pending-500",
};

export function getSkillCategoryBadgeClass(category: SkillEntry["category"]): string {
  return CATEGORY_BADGE_CLASSES[category] ?? CATEGORY_BADGE_CLASSES["Core UI"];
}

export function getSkillDotClass(category: SkillEntry["category"]): string {
  return CATEGORY_DOT_CLASSES[category] ?? CATEGORY_DOT_CLASSES["Core UI"];
}

export function findSkillBySlug(slug: string): SkillEntry | undefined {
  return SKILLS_CATALOG.find((s) => s.slug === slug);
}

export function getAdjacentSkills(slug: string): {
  prev?: SkillEntry;
  next?: SkillEntry;
} {
  const idx = SKILLS_CATALOG.findIndex((s) => s.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? SKILLS_CATALOG[idx - 1] : undefined,
    next: idx < SKILLS_CATALOG.length - 1 ? SKILLS_CATALOG[idx + 1] : undefined,
  };
}
