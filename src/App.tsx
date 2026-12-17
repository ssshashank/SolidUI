import { type JSX } from "@solidjs/web";
import { Title } from "@solidjs/meta";
import { useLocation } from "@solidjs/router";
import { createSignal, Loading, Show } from "solid-js";
import { SolidLoader } from "./components/_common/loader";
import { DocsSidebar } from "./inspector/DocsSidebar";
import { DocsTopbar } from "./inspector/DocsTopbar";
import { AppSoonerHost } from "./inspector/sooner";
import { usePWA } from "./reactive/createPWA";
import { useTheme } from "./reactive/createTheme";
import { Router } from "./router";
import "./App.css";

function AppShell(props: { children: JSX.Element }) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false);
  const isLanding = () => {
    const p = location.pathname.replace(/\/+$/, "") || "/";
    return p === "/" || p === "/index.html";
  };

  // the Luna documentation is its own site-like shell (header, sidebar): no component-inspector chrome around it
  const isLunaDocs = () => /^\/luna-docs(\/|$)/.test(location.pathname);

  return (
    <Show
      when={!isLanding() && !isLunaDocs()}
      fallback={
        <div class="min-h-screen w-full bg-bg-base text-text-primary">
          <Loading fallback={<SolidLoader fullHeight label="Loading..." />}>
            {props.children}
          </Loading>
        </div>
      }
    >
      <div class="flex min-h-screen flex-col bg-bg-base text-text-primary md:h-screen md:flex-row md:overflow-hidden">
        <DocsSidebar
          collapsed={sidebarCollapsed()}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />
        <div class="flex min-w-0 flex-1 flex-col md:h-screen md:overflow-hidden">
          <DocsTopbar
            sidebarCollapsed={sidebarCollapsed()}
            onExpandSidebar={() => setSidebarCollapsed(false)}
          />
          <main id="app-scroll-main" class="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] md:overscroll-contain">
            <Loading fallback={<SolidLoader fullHeight label="Loading component..." />}>
              {props.children}
            </Loading>
          </main>
        </div>
      </div>
    </Show>
  );
}

export default function App() {
  useTheme();
  usePWA();

  return (
    <Router>
      {(props) => (
        <>
          <Title>solidUI — Component Inspector</Title>
          <AppShell>{props.children}</AppShell>
          <AppSoonerHost />
        </>
      )}
    </Router>
  );
}
