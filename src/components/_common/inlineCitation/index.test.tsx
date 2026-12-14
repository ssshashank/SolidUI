import { describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import {
  InlineCitation,
  InlineCitationCard,
  InlineCitationCardBody,
  InlineCitationCardTrigger,
  InlineCitationCarousel,
  InlineCitationCarouselContent,
  InlineCitationCarouselHeader,
  InlineCitationCarouselIndex,
  InlineCitationCarouselItem,
  InlineCitationCarouselNext,
  InlineCitationCarouselPrev,
  InlineCitationQuote,
  InlineCitationSource,
  InlineCitationText,
} from "./index";

describe("<InlineCitation />", () => {
  it("renders inline citation pill, opens Portaled card, cycles carousel sources, without Solid diagnostics", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const dispose = render(
      () => (
        <p>
          <InlineCitation>
            <InlineCitationText>Solid 2.0 batches reactive updates per microtask</InlineCitationText>
            <InlineCitationCard>
              <InlineCitationCardTrigger
                sources={["https://docs.solidjs.com/concepts/signals", "https://vite.dev/guide"]}
              />
              <InlineCitationCardBody>
                <InlineCitationCarousel>
                  <InlineCitationCarouselHeader>
                    <InlineCitationCarouselPrev />
                    <InlineCitationCarouselNext />
                    <InlineCitationCarouselIndex />
                  </InlineCitationCarouselHeader>
                  <InlineCitationCarouselContent>
                    <InlineCitationCarouselItem>
                      <InlineCitationSource
                        title="Solid 2.0 Signals"
                        url="https://docs.solidjs.com/concepts/signals"
                        description="Fine-grained reactivity without virtual DOM diffing."
                      />
                      <InlineCitationQuote>Reads lag writes until the microtask or flush().</InlineCitationQuote>
                    </InlineCitationCarouselItem>
                    <InlineCitationCarouselItem>
                      <InlineCitationSource
                        title="Vite Guide"
                        url="https://vite.dev/guide"
                        description="Next-generation frontend build tooling."
                      />
                    </InlineCitationCarouselItem>
                  </InlineCitationCarouselContent>
                </InlineCitationCarousel>
              </InlineCitationCardBody>
            </InlineCitationCard>
          </InlineCitation>
        </p>
      ),
      host
    );

    try {
      flush();

      const trigger = host.querySelector("button") as HTMLButtonElement;
      expect(trigger).toBeTruthy();
      expect(trigger.textContent?.trim()).toBe("docs.solidjs.com +1");

      // Open Portaled hover card
      trigger.click();
      flush();

      const dialog = document.body.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialog).toBeTruthy();
      expect(dialog.textContent).toContain("1 / 2");
      expect(dialog.textContent).toContain("Solid 2.0 Signals");

      // Cycle to next source
      const nextBtn = dialog.querySelector('button[aria-label="Next citation"]') as HTMLButtonElement;
      nextBtn.click();
      flush();

      expect(dialog.textContent).toContain("2 / 2");
      expect(dialog.textContent).toContain("Vite Guide");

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
