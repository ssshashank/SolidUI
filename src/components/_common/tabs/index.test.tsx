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

  it("roving tabindex: only the active tab is a Tab stop; arrows, Home and End move the focus too and skip a locked tab", async () => {
    const { artifact } = await captureArtifact(() => {
      const { tabs, done } = mount({ lockedTabs: ["two"] });
      const stops = () => tabs().map((t) => t.getAttribute("tabindex"));
      const key = (k: string) => {
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
        flush();
      };
      expect(stops()).toEqual(["0", "-1", "-1"]);
      tabs()[0].focus();
      key("ArrowRight"); // Two is locked: straight to Three
      expect(document.activeElement).toBe(tabs()[2]);
      expect(tabs()[2].getAttribute("aria-selected")).toBe("true");
      expect(stops()).toEqual(["-1", "-1", "0"]);
      key("ArrowRight"); // wraps to One
      expect(document.activeElement).toBe(tabs()[0]);
      key("ArrowLeft"); // wraps back to Three, skipping nothing
      expect(document.activeElement).toBe(tabs()[2]);
      key("Home");
      expect(document.activeElement).toBe(tabs()[0]);
      key("End");
      expect(document.activeElement).toBe(tabs()[2]);
      done();
    });
    expectNoDiagnostics(artifact);
  });

  it("when no tab matches the active value, the first tab is still a Tab stop", () => {
    const { tabs, done } = mount({ defaultValue: "missing" });
    expect(tabs().map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    done();
  });
});
