import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { FileTree, type FileTreeNode } from "./index";

const SAMPLE_NODES: FileTreeNode[] = [
  {
    id: "src",
    name: "src",
    type: "folder",
    children: [
      { id: "app", name: "App.tsx", type: "file" },
      {
        id: "components",
        name: "components",
        type: "folder",
        children: [{ id: "button", name: "button.tsx", type: "file" }],
      },
    ],
  },
  { id: "pkg", name: "package.json", type: "file" },
];

describe("<FileTree />", () => {
  it("expands and shrinks folders, selects files, and supports keyboard arrows without Solid diagnostics", () => {
    const selected: string[] = [];
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(
      () => (
        <FileTree
          nodes={SAMPLE_NODES}
          defaultExpandedIds={["src"]}
          onSelect={(node) => selected.push(node.id)}
        />
      ),
      host
    );

    try {
      flush();

      expect(host.textContent).toContain("App.tsx");
      expect(host.textContent).not.toContain("button.tsx");

      // Expand nested 'components' folder via click
      const componentsBtn = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("components")
      ) as HTMLButtonElement;
      expect(componentsBtn).toBeTruthy();
      componentsBtn.click();
      flush();

      expect(host.textContent).toContain("button.tsx");

      // Select 'button.tsx'
      const buttonFile = Array.from(host.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("button.tsx")
      ) as HTMLButtonElement;
      buttonFile.click();
      flush();

      expect(selected).toContain("button");

      // Collapse 'components' via ArrowLeft
      componentsBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      flush();
      const componentsTreeItem = componentsBtn.closest('[role="treeitem"]');
      expect(componentsTreeItem?.getAttribute("aria-expanded")).toBe("false");

      // Expand 'components' via ArrowRight
      componentsBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      flush();
      expect(componentsTreeItem?.getAttribute("aria-expanded")).toBe("true");

      const solidDiagnostics = [...warnSpy.mock.calls, ...errSpy.mock.calls]
        .flat()
        .map(String)
        .filter((msg) => msg.includes("[STRICT_") || msg.includes("[REACTIVE_") || msg.includes("[EFFECT_"));
      expect(solidDiagnostics).toEqual([]);
    } finally {
      dispose();
      host.remove();
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
