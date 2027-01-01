/**
 * A page built by `agui` is on the screen before its script has run; the live page is drawn out of sight and takes its place
 * (`takeOver` in the AGUI host). While that goes on nothing may move again that the visitor already sees at its end, and what a
 * component still loads (the table of icons) has to be there first.
 */
let on = false;
const waits: Promise<unknown>[] = [];

/** True while the page is drawn out of sight: an animation goes straight to its end. */
export const still = () => on;
/** Something the drawing needs before it can be shown. */
export const waitFor = (p: Promise<unknown>) => {
  if (on) waits.push(p);
};
/** Starts the drawing; the answer ends it, and is there when everything it waited for has come (or failed). */
export function firstDrawing(): () => Promise<void> {
  on = true;
  return async () => {
    while (waits.length) await Promise.allSettled(waits.splice(0));
    on = false;
  };
}
