import type { DiffFile, DiffHunk, DiffLine } from "../components/_common/diffViewer";

/** A unified diff (what `git diff` prints) as the files, hunks and lines the DiffViewer draws. Anything that is not a diff gives no files. */
export function parseUnifiedDiff(text: string): DiffFile[] {
  const files: DiffFile[] = [];
  let file: DiffFile | null = null;
  let hunk: DiffHunk | null = null;
  let oldNo = 0;
  let newNo = 0;
  const strip = (p: string) => p.replace(/^"?[ab]\//, "").replace(/"$/, "").split("\t")[0];
  const start = (path: string) => {
    file = { id: `f${files.length + 1}`, path, status: "modified", additions: 0, deletions: 0, hunks: [] };
    files.push(file);
    hunk = null;
    return file;
  };
  for (const line of String(text ?? "").replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith("diff --git ")) {
      const m = /^diff --git a\/(.+?) b\/(.+)$/.exec(line);
      start(m ? m[2] : line.slice(11));
    } else if (line.startsWith("new file mode")) { if (file) (file as DiffFile).status = "added"; }
    else if (line.startsWith("deleted file mode")) { if (file) (file as DiffFile).status = "deleted"; }
    else if (line.startsWith("rename from") || line.startsWith("rename to")) { if (file) (file as DiffFile).status = "renamed"; }
    else if (line.startsWith("--- ")) {
      if (!file || (file as DiffFile).hunks.length) start(strip(line.slice(4)));
      if (line.slice(4).startsWith("/dev/null") && file) (file as DiffFile).status = "added";
    } else if (line.startsWith("+++ ")) {
      const p = line.slice(4);
      if (!file) start(strip(p));
      else if (p.startsWith("/dev/null")) (file as DiffFile).status = "deleted";
      else (file as DiffFile).path = strip(p);
    } else if (line.startsWith("@@")) {
      const m = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
      if (!m) continue;
      if (!file) start("diff");
      oldNo = Number(m[1]);
      newNo = Number(m[2]);
      hunk = { header: line, lines: [] };
      (file as unknown as DiffFile).hunks.push(hunk);
    } else if (hunk && file) {
      const f = file as DiffFile;
      const h = hunk as DiffHunk;
      let l: DiffLine | null = null;
      if (line.startsWith("+")) { l = { type: "add", newLine: newNo++, content: line.slice(1) }; f.additions++; }
      else if (line.startsWith("-")) { l = { type: "del", oldLine: oldNo++, content: line.slice(1) }; f.deletions++; }
      else if (line.startsWith(" ")) { l = { type: "context", oldLine: oldNo++, newLine: newNo++, content: line.slice(1) }; }
      if (l) h.lines.push(l);
    }
  }
  return files.filter((f) => f.hunks.length > 0);
}
