import { cleanup, fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { CodeBlock } from "./index";

afterEach(cleanup);
const json = '{\n  "name": "<b>my-app</b>",\n  "n": 3\n}\n\n';

test("the code is there to the letter, in colours, and as text only", () => {
  const { container } = render(() => <CodeBlock title="agui.json" language="json" code={json} />);
  expect(container.querySelector("pre code")!.textContent).toBe(json.trimEnd());
  expect(container.querySelector("pre b")).toBeNull();
  expect(container.querySelector(".token.property")!.textContent).toBe('"name"');
  expect(container.querySelector(".token.number")!.textContent).toBe("3");
  expect(container.textContent).toContain("agui.json");
  expect(container.querySelector("pre")!.getAttribute("aria-label")).toBe("Code: agui.json");
});

test("every language has its colours, text has none", () => {
  const code = { sh: "echo hi # now", js: "const a = 1", ts: "let a: string", tsx: "<A b={1} />", html: '<a href="/x">x</a>', css: "a { color: red }" } as const;
  for (const [language, text] of Object.entries(code) as [keyof typeof code, string][]) {
    const { container, unmount } = render(() => <CodeBlock language={language} code={text} />);
    expect(container.querySelector("pre")!.textContent, language).toBe(text);
    expect(container.querySelectorAll(".token").length, language).toBeGreaterThan(0);
    unmount();
  }
  const { container } = render(() => <CodeBlock code="const a = 1" />);
  expect(container.querySelectorAll(".token").length).toBe(0);
  expect(container.querySelector("pre")!.textContent).toBe("const a = 1");
});

test("Copy puts the code on the clipboard and says so", async () => {
  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true, writable: true });
  const { container } = render(() => <CodeBlock language="json" code={json} />);
  const button = container.querySelector("button")!;
  expect(button.textContent).toBe("Copy");
  fireEvent.click(button);
  await new Promise((r) => setTimeout(r, 20));
  flush();
  expect(writeText).toHaveBeenCalledWith(json.trimEnd());
  expect(button.textContent).toBe("Copied");
});

test("a language from data that is none, and spaces at the end, are kept as they are", () => {
  for (const language of ["constructor", "toString", "python"]) {
    const { container, unmount } = render(() => <CodeBlock language={language as "text"} code={"a = 1  \n"} />);
    expect(container.querySelector("pre")!.textContent, language).toBe("a = 1  ");
    unmount();
  }
});
