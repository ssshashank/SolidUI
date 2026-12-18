// Reads a solidUI component's TypeScript props type and says what each prop is, so the AGUI manifest does not repeat it by hand.
// Syntax only (oxc-parser): types declared in the same file are followed, types imported from elsewhere are reported as "unresolved".
//
//   import { readComponentProps } from "./ts-props.mjs";
//   const info = readComponentProps("src/components/_common/carousel/index.tsx", "Carousel");
//   info.props -> [{ name, optional, kind, type, enum?, default?, description, items? }]
//
// kind: "string" | "number" | "boolean" | "enum" | "array" | "callback" | "jsx" | "unresolved"
import fs from "node:fs";
import { parseSync } from "oxc-parser";

/** Props that are plumbing, not something a document sets. */
export const PLUMBING = new Set(["class", "style", "ref", "as", "children", "ariaLabel", "key"]);

export function readComponentProps(file, exportName) {
  const source = fs.readFileSync(file, "utf8");
  const parsed = parseSync(file, source, { lang: file.endsWith(".tsx") ? "tsx" : "ts" });
  if (parsed.errors.length) throw new Error(`${file}: ${parsed.errors[0].message}`);
  const comments = parsed.comments.filter((c) => c.type === "Block" && c.value.startsWith("*"));
  const decls = new Map(); // name -> interface or type alias node
  const imported = new Set();
  let component = null;

  const visit = (node) => {
    if (!node) return;
    if (node.type === "ImportDeclaration") for (const s of node.specifiers) imported.add(s.local.name);
    if (node.type === "ExportNamedDeclaration" || node.type === "ExportDefaultDeclaration") return visit(node.declaration);
    if (node.type === "TSInterfaceDeclaration" || node.type === "TSTypeAliasDeclaration") decls.set(node.id.name, node);
    if (node.type === "FunctionDeclaration" && node.id?.name === exportName) component = node;
    if (node.type === "VariableDeclaration") for (const d of node.declarations) if (d.id?.name === exportName) component = d;
  };
  for (const n of parsed.program.body) visit(n);
  if (!component) throw new Error(`${file}: no component named ${exportName}`);

  const text = (n) => source.slice(n.start, n.end).replace(/\s+/g, " ").trim();
  const docFor = (n) => {
    const c = comments.find((c) => c.end <= n.start && /^\s*$/.test(source.slice(c.end, n.start)));
    if (!c) return "";
    return c.value.split("\n").map((l) => l.replace(/^\s*\*+\s?/, "").trim()).filter(Boolean).join(" ").trim();
  };
  const defaultOf = (doc) => {
    const m = /\(default(?:s)?(?: to)?:?\s*([^)]+)\)/i.exec(doc) || /defaults? to ([^.,;]+)/i.exec(doc);
    if (!m) return undefined;
    const v = m[1].trim().replace(/^["'`]|["'`]$/g, "");
    if (v.length > 24 || /\b(when|if|unless|otherwise)\b|["'`]/.test(v)) return undefined; // a sentence, not a value
    if (v === "true") return true;
    if (v === "false") return false;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    return v;
  };

  // the type of the component's props: first parameter's annotation, or ParentComponent<Props>
  let propsNode = null;
  const fnOf = component.type === "FunctionDeclaration" ? component : component.init;
  const param = fnOf?.params?.[0];
  if (param?.typeAnnotation) propsNode = param.typeAnnotation.typeAnnotation;
  const idAnn = component.id?.typeAnnotation?.typeAnnotation;
  if (!propsNode && idAnn?.type === "TSTypeReference" && idAnn.typeArguments?.params?.[0]) propsNode = idAnn.typeArguments.params[0];
  if (!propsNode && decls.has(`${exportName}Props`)) propsNode = { type: "TSTypeReference", typeName: { type: "Identifier", name: `${exportName}Props` } };
  if (!propsNode) return { file, export: exportName, propsType: null, props: [], notes: ["no props type found"] };

  const notes = [];
  /** members of an interface / object type literal / alias to one; follows `extends` only inside this file */
  const membersOf = (node, seen = new Set()) => {
    if (!node) return [];
    if (node.type === "TSTypeLiteral") return node.members;
    if (node.type === "TSInterfaceDeclaration") {
      const own = node.body.body;
      const inherited = (node.extends || []).flatMap((e) => {
        const n = e.expression?.name;
        if (n && decls.has(n) && !seen.has(n)) return membersOf(decls.get(n), new Set([...seen, n]));
        notes.push(`extends ${n ?? text(e)} is declared elsewhere: its props are not listed`);
        return [];
      });
      return [...inherited, ...own];
    }
    if (node.type === "TSTypeAliasDeclaration") return membersOf(node.typeAnnotation, seen);
    if (node.type === "TSIntersectionType") return node.types.flatMap((t) => membersOf(t, seen));
    if (node.type === "TSTypeReference") {
      const n = node.typeName?.name;
      if (n && decls.has(n) && !seen.has(n)) return membersOf(decls.get(n), new Set([...seen, n]));
      notes.push(`${n ?? text(node)} is declared elsewhere: its props are not listed`);
    }
    return [];
  };

  const classify = (t, depth = 0) => {
    if (!t) return { kind: "unresolved", type: "unknown" };
    switch (t.type) {
      case "TSStringKeyword": return { kind: "string" };
      case "TSNumberKeyword": return { kind: "number" };
      case "TSBooleanKeyword": return { kind: "boolean" };
      case "TSFunctionType": return { kind: "callback", params: t.params.map((p) => ({ name: p.name ?? p.argument?.name ?? "arg", type: p.typeAnnotation ? text(p.typeAnnotation.typeAnnotation) : "unknown" })) };
      case "TSParenthesizedType": return classify(t.typeAnnotation, depth);
      case "TSLiteralType": {
        const v = t.literal;
        if (v.type === "Literal" && typeof v.value === "string") return { kind: "enum", enum: [v.value] };
        if (v.type === "Literal" && typeof v.value === "number") return { kind: "number" };
        if (v.type === "Literal" && typeof v.value === "boolean") return { kind: "boolean" };
        return { kind: "unresolved", type: text(t) };
      }
      case "TSUnionType": {
        const parts = t.types.filter((x) => x.type !== "TSUndefinedKeyword" && x.type !== "TSNullKeyword");
        const cls = parts.map((p) => classify(p, depth));
        if (cls.length && cls.every((c) => c.kind === "enum")) return { kind: "enum", enum: cls.flatMap((c) => c.enum) };
        if (cls.length === 1) return cls[0];
        if (cls.length && cls.every((c) => c.kind === cls[0].kind) && ["number", "string", "boolean"].includes(cls[0].kind)) return cls[0];
        if (cls.some((c) => c.kind === "jsx")) return { kind: "jsx" };
        return { kind: "unresolved", type: text(t) };
      }
      case "TSArrayType": {
        const el = classify(t.elementType, depth + 1);
        return arrayOf(el);
      }
      case "TSTypeReference": {
        const n = t.typeName?.type === "Identifier" ? t.typeName.name : text(t.typeName);
        if (n === "JSX.Element" || n === "Element") return { kind: "jsx" };
        if (n === "Array" && t.typeArguments?.params?.[0]) return arrayOf(classify(t.typeArguments.params[0], depth + 1));
        if (n === "Accessor" || n === "Setter") return { kind: "unresolved", type: text(t) };
        const d = decls.get(n);
        if (d && depth < 4) {
          if (d.type === "TSTypeAliasDeclaration") return classify(d.typeAnnotation, depth + 1);
          return objectOf(d, n, depth);
        }
        return { kind: "unresolved", type: text(t) };
      }
      case "TSTypeLiteral": return objectOf(t, null, depth);
      default: return { kind: "unresolved", type: text(t) };
    }
  };
  const arrayOf = (el) => (el.kind === "jsx" ? { kind: "jsx", many: true } : { kind: "array", items: el });
  const objectOf = (decl, name, depth) => {
    const fields = {};
    for (const m of membersOf(decl)) {
      if (m.type !== "TSPropertySignature" || !m.key?.name) continue;
      const c = classify(m.typeAnnotation?.typeAnnotation, depth + 1);
      fields[m.key.name] = { ...c, optional: !!m.optional, type: c.type ?? text(m.typeAnnotation.typeAnnotation), description: docFor(m) };
    }
    return { kind: "object", typeName: name, fields };
  };

  const props = [];
  for (const m of membersOf(propsNode.type === "TSTypeReference" ? (decls.get(propsNode.typeName?.name) ?? propsNode) : propsNode)) {
    if (m.type !== "TSPropertySignature" || !m.key?.name) continue;
    const ann = m.typeAnnotation?.typeAnnotation;
    const c = classify(ann);
    const description = docFor(m);
    const d = defaultOf(description);
    props.push({ name: m.key.name, optional: !!m.optional, ...c, type: c.type ?? text(ann), description, ...(d !== undefined ? { default: d } : {}) });
  }
  return { file, export: exportName, propsType: text(propsNode), props, notes: [...new Set(notes)] };
}

/** One prop as the AGUI manifest would declare it, or null when a document cannot set it (callback, JSX, plumbing). */
export function toManifestProp(p) {
  if (PLUMBING.has(p.name) || p.kind === "callback" || p.kind === "jsx" || p.kind === "unresolved") return null;
  const out = { type: p.kind === "enum" ? "string" : p.kind === "array" || p.kind === "object" ? "array" : p.kind };
  if (p.kind === "object") return null;
  if (!p.optional) out.required = true;
  if (p.description) out.description = p.description;
  if (p.kind === "enum") out.enum = p.enum;
  if (p.default !== undefined) out.default = p.default;
  if (p.kind === "array") {
    const it = p.items;
    if (it.kind === "object") {
      out.items = { type: "object", fields: Object.fromEntries(Object.entries(it.fields).map(([k, f]) => [k, fieldOf(f)]).filter(([, f]) => f)) };
    } else if (["string", "number", "boolean"].includes(it.kind)) out.items = it.kind;
    else return null;
  }
  return out;
}
const fieldOf = (f) => {
  if (f.kind === "callback" || f.kind === "jsx" || f.kind === "unresolved" || f.kind === "object" || f.kind === "array") return null;
  const o = { type: f.kind === "enum" ? "string" : f.kind };
  if (!f.optional) o.required = true;
  if (f.kind === "enum") o.enum = f.enum;
  return o;
};

/** The events a document could get from the callbacks: onChange -> change, onSlideChange -> slideChange. */
export function toEvents(info) {
  return info.props.filter((p) => p.kind === "callback" && /^on[A-Z]/.test(p.name)).map((p) => {
    const name = p.name[2].toLowerCase() + p.name.slice(3);
    return { event: name, callback: p.name, description: p.description, params: p.params };
  });
}
