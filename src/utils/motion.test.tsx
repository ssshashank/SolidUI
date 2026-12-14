import { fireEvent, render } from "@solidjs/testing-library";
import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { createSignal, flush, Show } from "solid-js";
import { describe, expect, test } from "vitest";

import { Accordion, AccordionItem } from "../components/_common/accordion";
import { Button } from "../components/_common/button";
import { motionEnter, motionHoverLift, motionNavItem, motionNudge, motionPop, motionPress } from "./motion";

describe("motion microanimations", () => {
  test("motion directives attach and clean up without Solid 2.0 diagnostics", async () => {
    const { artifact } = await captureArtifact(
      () => {
        const [visible, setVisible] = createSignal(true);
        const { getByText, queryByText } = render(() => (
          <div>
            <Button variant="secondary" size="sm">
              Press Me
            </Button>
            <Show when={visible()}>
              <div ref={motionEnter()}>
                <span ref={motionPop()}>Badge</span>
                <a href="/" ref={motionNudge()}>
                  Link
                </a>
                <a href="/components/button" ref={motionNavItem()}>
                  Nav Item
                </a>
                <div ref={motionHoverLift()}>Card</div>
                <button type="button" ref={motionPress()} onClick={() => setVisible(false)}>
                  Hide
                </button>
              </div>
            </Show>
            <Accordion>
              <AccordionItem title="Details">Body</AccordionItem>
            </Accordion>
          </div>
        ));

        const pressBtn = getByText("Press Me");
        fireEvent.pointerDown(pressBtn);
        fireEvent.pointerUp(pressBtn);

        const link = getByText("Link");
        fireEvent.pointerEnter(link);
        fireEvent.pointerLeave(link);

        const hideBtn = getByText("Hide");
        fireEvent.click(hideBtn);
        flush();
        expect(queryByText("Badge")).toBeNull();
      },
      { scenario: "motion-microanimations" }
    );

    expectNoDiagnostics(artifact);
  });
});
