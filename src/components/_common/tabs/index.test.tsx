import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./index";

const mount = (props: { defaultValue?: string; lockedTabs?: string[] }) => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const dispose = render(
    () => (
      <Tabs {...props}>
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
          <TabsTrigger value="three">Three</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Body one</TabsContent>
        <TabsContent value="two">Body two</TabsContent>
        <TabsContent value="three">Body three</TabsContent>
      </Tabs>
    ),
    host
  );
  flush();
  const tabs = () => [...host.querySelectorAll<HTMLElement>("[role=tab]")];
  return { host, tabs, done: () => (dispose(), host.remove()) };
};

describe("<Tabs />", () => {
  it("aria-selected reads true / false, aria-disabled only on a locked tab; without defaultValue the first tab is active", async () => {
    const { artifact } = await captureArtifact(() => {
      const { host, tabs, done } = mount({ lockedTabs: ["three"] });
      expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
      expect(host.textContent).toContain("Body one");
      expect(tabs().map((t) => t.getAttribute("aria-disabled"))).toEqual([null, null, "true"]);
      tabs()[1].click();
      flush();
      expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
      tabs()[2].click(); // locked: nothing changes
      flush();
      expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
      done();
    });
    expectNoDiagnostics(artifact);
  });

  it("defaultValue picks the active tab", () => {
    const { tabs, done } = mount({ defaultValue: "two" });
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
    done();
  });
});
