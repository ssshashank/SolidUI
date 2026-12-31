import { afterEach, describe, expect, it, vi } from "vitest";

// the kit's stand-in for "motion" (motion-late.ts): it comes after the page, on the person's first move, or when something animates
const real = { loads: 0, press: vi.fn(() => () => {}), hover: vi.fn(() => () => {}), animate: vi.fn(() => ({ stop: vi.fn(), finished: Promise.resolve("done") })) };
/** a new copy of the module; `broken`: the package cannot be fetched */
const fresh = async (broken = false) => { vi.resetModules(); vi.doMock("./motion-real", () => { real.loads++; if (broken) throw new Error("offline"); return { ...real }; }); real.loads = 0; for (const f of [real.press, real.hover, real.animate]) f.mockClear(); return import("./motion-late"); };
const settle = () => new Promise((r) => setTimeout(r, 20));

describe("the kit's late animation package", () => {
  afterEach(() => vi.useRealTimers());
  it("comes by itself a second after the page", async () => {
    const m = await fresh();
    vi.useFakeTimers();
    m.press(document.createElement("button"), (() => {}) as never);
    await vi.advanceTimersByTimeAsync(900);
    expect(real.loads).toBe(0);
    await vi.advanceTimersByTimeAsync(200);
    await vi.waitFor(() => expect(real.press).toHaveBeenCalledTimes(1));
  });
  it("offline: an animation starts at its first frame and goes to its end", async () => {
    const m = await fresh(true);
    const el = document.createElement("div"), button = document.createElement("button");
    m.press(button, (() => {}) as never);
    const a = m.animate(el, { opacity: [0, 1], y: [8, 0], height: ["0px", "40px"] });
    expect([el.style.opacity, el.style.transform, el.style.height]).toEqual(["0", "translateY(8px)", "0px"]);
    await a.finished;
    expect([el.style.opacity, el.style.transform, el.style.height]).toEqual(["1", "none", "40px"]);
    const loads = real.loads;
    await m.animate(el, { rotate: 180, scale: 0.9 }, { duration: 0 }).finished;
    expect(real.loads).toBe(loads);
    expect(el.style.transform).toBe("rotate(180deg) scale(0.9)");
    let seen = 0;
    await m.animate(1, 5, { onUpdate: (v) => { seen = v; } }).finished;
    expect(seen).toBe(5);
    expect(real.press).not.toHaveBeenCalled();
    // back online: the next move fetches it, and the button that waited gets its press
    vi.doMock("./motion-real", () => ({ ...real }));
    document.dispatchEvent(new Event("pointerover"));
    await vi.waitFor(() => expect(real.press).toHaveBeenCalledTimes(1));
  });
  it("a package that comes slowly does not hold up an animation: it goes to its end and is not played later", async () => {
    const m = await fresh();
    vi.doMock("./motion-real", async () => { await new Promise((r) => setTimeout(r, 250)); return { ...real }; });
    const el = document.createElement("div"), t0 = performance.now();
    await m.animate(el, { opacity: [0, 1] }).finished;
    expect(performance.now() - t0).toBeLessThan(220);
    expect(el.style.opacity).toBe("1");
    await new Promise((r) => setTimeout(r, 300));
    expect(real.animate).not.toHaveBeenCalled();
  });
  it("loads on the person's first move and then attaches what waited, once", async () => {
    const m = await fresh();
    const a = document.createElement("button"), gone = document.createElement("button");
    m.press(a, (() => {}) as never);
    m.press(gone, (() => {}) as never)();
    await settle();
    expect(real.loads).toBe(0);
    document.dispatchEvent(new Event("pointerover"));
    document.dispatchEvent(new Event("keydown"));
    await settle();
    expect(real.loads).toBe(1);
    expect(real.press.mock.calls.filter((c) => [a, gone].includes((c as unknown[])[0] as HTMLButtonElement))).toEqual([[a, expect.any(Function)]]);
    m.hover(a, (() => {}) as never);
    expect(real.hover).toHaveBeenCalledTimes(1);
  });
  it("an animation loads it, starts when it is there and says when it is done; a stopped one never starts", async () => {
    const m = await fresh();
    const el = document.createElement("div");
    const one = m.animate(el, { opacity: 0 }), two = m.animate(el, { opacity: 1 });
    two.stop();
    await one.finished; await two.finished;
    expect(real.animate).toHaveBeenCalledTimes(1);
  });
});
