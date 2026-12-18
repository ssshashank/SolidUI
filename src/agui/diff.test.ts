import { describe, expect, it } from "vitest";
import { parseUnifiedDiff } from "./diff";

const GIT = `diff --git a/src/app.ts b/src/app.ts
index 111..222 100644
--- a/src/app.ts
+++ b/src/app.ts
@@ -1,3 +1,4 @@
 const a = 1;
-const b = 2;
+const b = 3;
+const c = 4;
 export {};
diff --git a/new.txt b/new.txt
new file mode 100644
--- /dev/null
+++ b/new.txt
@@ -0,0 +1,2 @@
+one
+two
`;

describe("parseUnifiedDiff", () => {
  it("reads files, statuses, counts and line numbers from git diff output", () => {
    const f = parseUnifiedDiff(GIT);
    expect(f.map((x) => [x.path, x.status, x.additions, x.deletions])).toEqual([["src/app.ts", "modified", 2, 1], ["new.txt", "added", 2, 0]]);
    expect(f[0].hunks[0].lines.map((l) => [l.type, l.oldLine, l.newLine])).toEqual([["context", 1, 1], ["del", 2, undefined], ["add", undefined, 2], ["add", undefined, 3], ["context", 3, 4]]);
  });
  it("reads a plain diff without the git header", () => {
    const f = parseUnifiedDiff("--- a/x.js\n+++ b/x.js\n@@ -1 +1 @@\n-a\n+b\n");
    expect(f).toHaveLength(1);
    expect(f[0].path).toBe("x.js");
  });
  it("gives nothing for text that is not a diff, and never throws", () => {
    expect(parseUnifiedDiff("hello world")).toEqual([]);
    expect(parseUnifiedDiff(undefined as never)).toEqual([]);
    expect(parseUnifiedDiff("@@ garbage @@\n+x")).toEqual([]);
  });
});
