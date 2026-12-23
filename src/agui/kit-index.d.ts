// built by the agui-kit-index plugin of vite.agui-kit.config.ts (the AGUI kit bundle only)
declare module "virtual:agui-kit-index" {
  const index: {
    /** every component the mapping table describes: its plan, and whether it takes children */
    plans: Record<string, { plan: unknown; children: boolean }>;
    /** every hand-written component: the file it is in, and the library modules (components/_common/<dir>) it draws with */
    hand: Record<string, { file: "core" | "extra" | "landing"; mods: string[] }>;
  };
  export default index;
}
