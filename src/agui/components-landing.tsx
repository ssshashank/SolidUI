import { For, Show, createSignal, onCleanup } from "solid-js";
import type { JSX } from "@solidjs/web/jsx-runtime";
import { safeHref, safePicture } from "./addresses";
import type { Ctx } from "./components";
import { ICONS } from "./components-extra";
import { firstHtml } from "../utils/firstHtml";

/**
 * Landing page blocks: a top bar, a hero, a section, a feature, a pricing plan, a testimonial and a call to action band.
 * Each is one component a document places, so "build me a landing page" is a short list of blocks, not a hundred layout nodes.
 * Links are checked (https, mailto, a path or #), images must be https, and text is always text.
 */
const str = (v: unknown) => (v == null ? "" : String(v));
const rows = (v: unknown): Record<string, any>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const has = (v: unknown) => v != null && v !== "";

const BTN = "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer no-underline";
const BTN_PRIMARY = `${BTN} bg-primary-600 text-white border border-primary-700/40 hover:bg-primary-500`;
const BTN_SECONDARY = `${BTN} bg-bg-surface-2 text-text-primary border border-border hover:bg-bg-surface-3 hover:border-border-strong`;
const BTN_ON_BRAND = `${BTN} bg-white text-primary-700 hover:bg-white/90`;
const BTN_ON_BRAND_2 = `${BTN} border border-white/60 text-white hover:bg-white/10`;

/** The page's theme as <html> has it (data-theme, set by the theme.toggle action), followed as it changes. Dark unless "light". */
function pageTheme() {
  const read = () => (typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const [theme, setTheme] = createSignal(read());
  if (typeof MutationObserver !== "undefined") {
    const o = new MutationObserver(() => setTheme(read()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    onCleanup(() => o.disconnect());
  }
  return theme;
}

/** An icon button for dark and light: a sun while dark (press for light), a moon while light. It reports `theme`. */
function ThemeButton(props: { c: Ctx }) {
  const theme = pageTheme();
  const svg = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" } as const;
  const moon = (cls: string) => <svg {...svg} class={cls || undefined}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>;
  const sun = (cls: string) => <svg {...svg} class={cls || undefined}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></svg>;
  return (
    <button
      type="button"
      class="inline-flex size-9 items-center justify-center rounded-md border border-border-subtle text-text-secondary transition-colors hover:bg-bg-surface-2 hover:text-text-primary cursor-pointer"
      aria-label={theme() === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme() === "dark" ? "Light theme" : "Dark theme"}
      onClick={() => props.c.emit("theme")}
    >
      {/* the first HTML is written before anybody knows the visitor's theme: it has both, and the CSS shows one */}
      <Show when={firstHtml()} fallback={theme() === "dark" ? sun("") : moon("")}>
        {sun("hidden dark:block")}
        {moon("dark:hidden")}
      </Show>
    </button>
  );
}

/** A link when the document gave an href, otherwise a button that reports the event. Both report the event. */
function Action(props: { label: unknown; href: unknown; cls: string; c: Ctx; event: string }) {
  const href = () => safeHref(props.href);
  return (
    <Show when={has(props.label)}>
      <Show
        when={href()}
        fallback={
          <button type="button" class={props.cls} onClick={() => props.c.emit(props.event)}>
            {str(props.label)}
          </button>
        }
      >
        <a class={props.cls} href={href()} onClick={() => props.c.emit(props.event)}>
          {str(props.label)}
        </a>
      </Show>
    </Show>
  );
}

const TONE: Record<string, string> = {
  default: "bg-bg-base text-text-primary",
  muted: "bg-bg-surface text-text-primary",
  brand: "bg-primary-600 text-white",
};

export const LANDING: Record<string, (c: Ctx) => JSX.Element> = {
  Navbar: (c) => (
    <header data-agui-tone="theme" class={["agui-wide flex w-full items-center justify-between gap-4 border-b border-border-subtle bg-bg-base px-6 py-3", c.p("sticky") === true ? "sticky top-0 z-30" : ""]}>
      <a href="#" class="text-base font-semibold text-text-primary no-underline">{str(c.p("brand"))}</a>
      <nav class="hidden items-center gap-6 text-sm text-text-secondary md:flex">
        <For each={rows(c.p("links"))}>{(l) => <a class="no-underline hover:text-text-primary" href={safeHref(l.href) ?? "#"}>{str(l.label)}</a>}</For>
      </nav>
      <div class="flex items-center gap-2">
        <Show when={c.p("themeToggle") === true}><ThemeButton c={c} /></Show>
        <Action label={c.p("actionLabel")} href={c.p("actionHref")} cls={BTN_PRIMARY} c={c} event="action" />
      </div>
    </header>
  ),

  Hero: (c) => {
    const center = () => c.p("align") !== "start";
    return (
      <section class={["agui-wide flex w-full flex-col gap-6 px-6 py-16", center() ? "items-center text-center" : "items-start text-left"]}>
        <Show when={has(c.p("badge"))}>
          <span class="rounded-full border border-border bg-bg-surface-2 px-3 py-1 text-xs font-medium text-text-secondary">{str(c.p("badge"))}</span>
        </Show>
        <h1 class={["max-w-3xl text-4xl font-semibold tracking-tight text-text-primary sm:text-5xl", center() ? "text-center" : "text-left"]}>{str(c.p("title"))}</h1>
        <Show when={has(c.p("subtitle"))}>
          <p class={["max-w-2xl text-lg text-text-secondary", center() ? "text-center" : "text-left"]}>{str(c.p("subtitle"))}</p>
        </Show>
        <div class={["flex flex-wrap gap-3", center() ? "justify-center" : ""]}>
          <Action label={c.p("primaryLabel")} href={c.p("primaryHref")} cls={BTN_PRIMARY} c={c} event="primary" />
          <Action label={c.p("secondaryLabel")} href={c.p("secondaryHref")} cls={BTN_SECONDARY} c={c} event="secondary" />
        </div>
        <Show when={safePicture(c.p("image"))}>
          <img class="mt-4 w-full max-w-4xl rounded-xl border border-border-subtle object-cover shadow-lg" src={safePicture(c.p("image"))} alt={str(c.p("imageAlt"))} loading="lazy" referrerpolicy="no-referrer" />
        </Show>
      </section>
    );
  },

  Section: (c) => (
    <section data-agui-tone="theme" class={["agui-wide w-full px-6 py-12", TONE[str(c.p("tone"))] ?? TONE.default]}>
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <Show when={has(c.p("title")) || has(c.p("subtitle"))}>
          <div class={["flex flex-col gap-2", c.p("align") === "start" ? "items-start text-left" : "items-center text-center"]}>
            <Show when={has(c.p("title"))}>
              <h2 class={["text-2xl font-semibold tracking-tight text-inherit sm:text-3xl", c.p("align") === "start" ? "text-left" : "text-center"]}>{str(c.p("title"))}</h2>
            </Show>
            <Show when={has(c.p("subtitle"))}>
              <p class={["max-w-2xl text-base", c.p("tone") === "brand" ? "text-white/80" : "text-text-secondary"]}>{str(c.p("subtitle"))}</p>
            </Show>
          </div>
        </Show>
        {c.children}
      </div>
    </section>
  ),

  Feature: (c) => (
    <div class="flex flex-col gap-3 rounded-xl border border-border-subtle bg-bg-surface p-5">
      <Show when={has(c.p("icon"))}>
        <span class="grid size-10 place-items-center rounded-lg bg-primary-subtle-bg text-lg" aria-hidden="true">{(() => { const I = ICONS[str(c.p("icon")).toLowerCase()]; return I ? <I size={20} /> : str(c.p("icon")); })()}</span>
      </Show>
      <h3 class="text-base font-semibold text-text-primary">{str(c.p("title"))}</h3>
      <Show when={has(c.p("text"))}>
        <p class="text-sm text-text-secondary">{str(c.p("text"))}</p>
      </Show>
    </div>
  ),

  PricingPlan: (c) => {
    const pop = () => c.p("highlighted") === true;
    return (
      <div data-agui-tone="theme" class={["relative flex flex-col gap-4 rounded-xl border bg-bg-surface p-6", pop() ? "border-primary-600 shadow-lg ring-1 ring-primary-600" : "border-border-subtle"]}>
        <Show when={pop() && has(c.p("badge"))}>
          <span class="absolute -top-3 left-6 rounded-full bg-primary-600 px-3 py-0.5 text-xs font-medium text-white">{str(c.p("badge"))}</span>
        </Show>
        <h3 class="text-base font-semibold text-text-primary">{str(c.p("name"))}</h3>
        <div class="flex items-baseline gap-1">
          <span class="text-4xl font-semibold tracking-tight text-text-primary">{str(c.p("price"))}</span>
          <Show when={has(c.p("period"))}>
            <span class="text-sm text-text-tertiary">{str(c.p("period"))}</span>
          </Show>
        </div>
        <Show when={has(c.p("description"))}>
          <p class="text-sm text-text-secondary">{str(c.p("description"))}</p>
        </Show>
        <ul class="flex flex-col gap-2 text-sm text-text-primary">
          <For each={strs(c.p("features"))}>
            {(f) => (
              <li class="flex items-start gap-2">
                <span class="text-primary-600" aria-hidden="true">✓</span>
                <span>{f}</span>
              </li>
            )}
          </For>
        </ul>
        <div class="mt-auto pt-2 [&>*]:w-full">
          <Action label={c.p("ctaLabel") ?? "Choose"} href={c.p("ctaHref")} cls={pop() ? BTN_PRIMARY : BTN_SECONDARY} c={c} event="choose" />
        </div>
      </div>
    );
  },

  Testimonial: (c) => (
    <figure data-agui-tone="theme" class="flex flex-col gap-4 rounded-xl border border-border-subtle bg-bg-surface p-6">
      <blockquote class="text-base text-text-primary">“{str(c.p("quote"))}”</blockquote>
      <figcaption class="flex items-center gap-3">
        <Show when={safePicture(c.p("avatar"))} fallback={<span class="grid size-9 place-items-center rounded-full bg-primary-subtle-bg text-xs font-semibold">{str(c.p("name")).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?"}</span>}>
          <img class="size-9 rounded-full object-cover" src={safePicture(c.p("avatar"))} alt="" referrerpolicy="no-referrer" />
        </Show>
        <span class="flex flex-col text-sm">
          <span class="font-medium text-text-primary">{str(c.p("name"))}</span>
          <Show when={has(c.p("role"))}>
            <span class="text-text-tertiary">{str(c.p("role"))}</span>
          </Show>
        </span>
      </figcaption>
    </figure>
  ),

  CallToAction: (c) => (
    <section class="agui-wide w-full px-6 py-8">
      <div class="mx-auto flex max-w-5xl flex-col items-center gap-4 rounded-2xl bg-primary-600 px-8 py-12 text-center text-white">
        <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-inherit sm:text-3xl">{str(c.p("title"))}</h2>
        <Show when={has(c.p("text"))}>
          <p class="max-w-xl text-base text-white/80">{str(c.p("text"))}</p>
        </Show>
        <div class="flex flex-wrap justify-center gap-3">
          <Action label={c.p("buttonLabel")} href={c.p("buttonHref")} cls={BTN_ON_BRAND} c={c} event="press" />
          <Action label={c.p("secondaryLabel")} href={c.p("secondaryHref")} cls={BTN_ON_BRAND_2} c={c} event="secondary" />
        </div>
      </div>
    </section>
  ),
};
