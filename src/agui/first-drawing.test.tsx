import { afterEach, describe, expect, it } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { firstDrawing, still, waitFor } from "./first-drawing";
import { animate } from "./motion-late";
import { Stepper, StepperItem, StepperList } from "../components/_common/stepper";

afterEach(() => document.body.replaceChildren());

describe("a page that is drawn again while it is on the screen", () => {
  it("ends when everything it waited for has come, also what fails or is asked for meanwhile", async () => {
    const done: string[] = [];
    waitFor(Promise.resolve().then(() => done.push("before: nobody waits")));
    const end = firstDrawing();
    expect(still()).toBe(true);
    waitFor(new Promise((r) => setTimeout(() => {
      done.push("icons");
      waitFor(new Promise((r2) => setTimeout(() => r2(done.push("more")), 10)));
      r(0);
    }, 10)));
    waitFor(Promise.reject(new Error("offline")));
    await end();
    expect(done.slice(1)).toEqual(["icons", "more"]);
    expect(still()).toBe(false);
  });

  it("an animation goes straight to its end", async () => {
    const el = document.createElement("div");
    const end = firstDrawing();
    animate(el, { opacity: [0, 1], y: [8, 0] }, { duration: 0.3 });
    expect(el.style.opacity).toBe("1");
    expect(el.style.transform).toBe("none");
    await end();
  });
});

it("a Stepper that is given its steps knows them all from the first drawing", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => (
    <Stepper steps={["a", "b", "c"]} defaultValue="b">
      <StepperList><StepperItem value="a" label="A" /><StepperItem value="b" label="B" /><StepperItem value="c" label="C" /></StepperList>
    </Stepper>
  ), host);
  // before any effect has run
  const items = () => [...host.querySelectorAll("[role=listitem]")].map((e) => `${e.getAttribute("data-status")} ${e.querySelector("button span")?.textContent ?? "✓"}`);
  expect(items()).toEqual(["completed ✓", "active 2", "upcoming 3"]);
  flush();
  expect(items()).toEqual(["completed ✓", "active 2", "upcoming 3"]);
  dispose();
});
