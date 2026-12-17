/** The Luna documentation pages: Markdown files in content/luna-docs, with a small frontmatter. */
export interface DocPage {
  slug: string;
  title: string;
  description: string;
  group: string;
  order: number;
  body: string;
}

const FILES = import.meta.glob("../../content/luna-docs/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

function parse(raw: string, slug: string): DocPage {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const fm = m?.[1] ?? "";
  const get = (k: string) => fm.match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1]?.trim();
  return {
    slug,
    title: get("title") ?? slug,
    description: get("description") ?? "",
    group: get("group") ?? "Guides",
    order: Number(get("order") ?? 99),
    body: (m?.[2] ?? raw).trim(),
  };
}

export const DOC_PAGES: DocPage[] = Object.entries(FILES)
  .map(([path, raw]) => parse(raw, path.split("/").pop()!.replace(/\.md$/i, "")))
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

/** The order the groups appear in the sidebar. A group not listed here goes last. */
export const GROUP_ORDER = ["Start here", "Tutorials", "Reference", "For AI agents"];

export function groupedPages(): { group: string; pages: DocPage[] }[] {
  const names = [...new Set(DOC_PAGES.map((p) => p.group))].sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a), ib = GROUP_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return names.map((group) => ({ group, pages: DOC_PAGES.filter((p) => p.group === group) }));
}

export const findPage = (slug: string) => DOC_PAGES.find((p) => p.slug === slug);

/** Previous and next page in reading order (the sidebar order). */
export function neighbours(slug: string): { prev?: DocPage; next?: DocPage } {
  const flat = groupedPages().flatMap((g) => g.pages);
  const i = flat.findIndex((p) => p.slug === slug);
  return i < 0 ? {} : { prev: flat[i - 1], next: flat[i + 1] };
}
