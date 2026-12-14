import type { ParentProps } from "solid-js";
import { HydrationScript } from "@solidjs/web";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("solidui-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}var p=localStorage.getItem("solidui-theme-preset");if(p!=="warm"&&p!=="slate"&&p!=="sage"&&p!=="rose"&&p!=="ocean"&&p!=="violet"&&p!=="ink"){p="warm";}var r=document.documentElement;r.setAttribute("data-theme",t);r.setAttribute("data-preset",p);r.classList.toggle("dark",t==="dark");r.classList.toggle("light",t==="light");r.style.colorScheme=t;}catch(e){}})();`;

export default function Document(props: ParentProps) {
  return (
    <html lang="en" data-theme="dark" data-preset="warm" class="dark">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0b0c0e" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#fcfaf5" media="(prefers-color-scheme: light)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="solidUI" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
        <link rel="alternate icon" href="/favicon.ico?v=2" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="preload" as="font" type="font/woff2" crossorigin="" href="/fonts/allo-variable-friendly-latin.woff2" />
        <link rel="preload" as="font" type="font/woff2" crossorigin="" href="/fonts/PaperMono-Variable.woff2" />
        <title>solidUI — Component Inspector</title>
        <script>{THEME_INIT_SCRIPT}</script>
        <HydrationScript />
      </head>
      <body class="bg-bg-base text-text-primary font-sans text-left antialiased">
        {props.children}
      </body>
    </html>
  );
}
