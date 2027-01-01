/**
 * True while the kit writes a page's first HTML as text (src/agui/ssr-entry.tsx). That text is on the screen before any script runs and
 * the live page then takes its place, so a component writes here what it looks like once it is live: a picture that has loaded, a bar
 * that has come in. Never true in a browser, nor in a server render that is hydrated later (its first look has to be the same there).
 */
let on = false;
export const firstHtml = () => on;
export const writeFirstHtml = () => {
  on = true;
};
