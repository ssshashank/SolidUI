export interface ContentGuideEntry {
  slug: string;
  title: string;
  description: string;
  category: string;
  order: number;
  filePath: string;
  rawMarkdown: string;
  bodyMarkdown: string;
}

const GUIDE_FILES = import.meta.glob("../../content/guides/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function parseGuideFrontmatter(raw: string, fallbackSlug: string) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return {
      title: fallbackSlug,
      description: "",
      category: "Guide",
      order: 99,
      body: raw.trim(),
    };
  }
  const fm = match[1];
  const body = match[2].trim();
  const title = fm.match(/^title:\s*(.+)$/m)?.[1]?.trim() ?? fallbackSlug;
  const description = fm.match(/^description:\s*(.+)$/m)?.[1]?.trim() ?? "";
  const category = fm.match(/^category:\s*(.+)$/m)?.[1]?.trim() ?? "Guide";
  const orderRaw = fm.match(/^order:\s*(\d+)$/m)?.[1];
  const order = orderRaw ? Number(orderRaw) : 99;
  return { title, description, category, order, body };
}

export const CONTENT_GUIDES: ContentGuideEntry[] = Object.entries(GUIDE_FILES)
  .map(([filePath, rawMarkdown]) => {
    const slug = filePath.split("/").pop()?.replace(/\.md$/i, "") ?? "guide";
    const parsed = parseGuideFrontmatter(rawMarkdown, slug);
    return {
      slug,
      title: parsed.title,
      description: parsed.description,
      category: parsed.category,
      order: parsed.order,
      filePath: `content/guides/${slug}.md`,
      rawMarkdown,
      bodyMarkdown: parsed.body,
    };
  })
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

export function findGuideBySlug(slug: string): ContentGuideEntry | undefined {
  return CONTENT_GUIDES.find((g) => g.slug === slug);
}

export function getAdjacentGuides(slug: string): {
  prev?: ContentGuideEntry;
  next?: ContentGuideEntry;
} {
  const idx = CONTENT_GUIDES.findIndex((g) => g.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? CONTENT_GUIDES[idx - 1] : undefined,
    next: idx < CONTENT_GUIDES.length - 1 ? CONTENT_GUIDES[idx + 1] : undefined,
  };
}
