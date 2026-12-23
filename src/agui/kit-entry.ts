// Entry for the standalone Solid kit bundle used by AGUI (agui dev, agui build, the docs site): the real solidUI components, plus the theme
// tokens and Tailwind classes they need. Each component's code is a chunk of its own, loaded when a page uses it (kit-lazy.ts).
import "../App.css";
export { solidKit } from "./kit-lazy";
