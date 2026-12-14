import Prism from "prismjs";

// Ensure Prism grammar side-effect imports attach to this shared instance.
Prism.manual = true;
(globalThis as typeof globalThis & { Prism?: typeof Prism }).Prism = Prism;

export default Prism;
