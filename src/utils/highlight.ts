import Prism from "./prismSetup";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-json";
import "prismjs/components/prism-css";
import "prismjs/components/prism-bash";

export interface HighlightSegment {
  text: string;
  className?: string;
}

export function tokenizeCode(code: string, language = "tsx"): HighlightSegment[] {
  const normalized = language.toLowerCase();
  const grammar =
    Prism.languages[normalized] ??
    Prism.languages.tsx ??
    Prism.languages.typescript ??
    Prism.languages.javascript;

  if (!grammar) return [{ text: code }];

  const result: HighlightSegment[] = [];
  const walk = (
    node: string | Prism.Token | (string | Prism.Token)[],
    inheritedClass?: string
  ) => {
    if (typeof node === "string") {
      result.push({ text: node, className: inheritedClass });
      return;
    }
    if (Array.isArray(node)) {
      for (const child of node) walk(child, inheritedClass);
      return;
    }
    const alias = Array.isArray(node.alias) ? node.alias.join(" ") : node.alias;
    const tokenClass = ["token", node.type, alias, inheritedClass]
      .filter(Boolean)
      .join(" ");
    walk(node.content as string | Prism.Token | (string | Prism.Token)[], tokenClass);
  };

  try {
    walk(Prism.tokenize(code, grammar));
  } catch {
    return [{ text: code }];
  }
  return result;
}
