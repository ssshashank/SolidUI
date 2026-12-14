import { Title } from "@solidjs/meta";
import { createSignal, Loading } from "solid-js";
import { SolidLoader } from "./components/_common/loader";
import { DocsSidebar } from "./inspector/DocsSidebar";
import { DocsTopbar } from "./inspector/DocsTopbar";
import { AppSoonerHost } from "./inspector/sooner";
import { usePWA } from "./reactive/createPWA";
import { useTheme } from "./reactive/createTheme";
import { Router } from "./router";
import "./App.css";

export default function App() {
  useTheme();
  usePWA();
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false);

  return (
    <Router>
      {(props) => (
        <>
          <Title>solidUI — Component Inspector</Title>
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
              <main id="app-scroll-main" class="min-w-0 flex-1 md:overflow-y-auto md:overscroll-contain">
                <Loading fallback={<SolidLoader fullHeight label="Loading component..." />}>
                  {props.children}
                </Loading>
              </main>
            </div>
          </div>
          <AppSoonerHost />
        </>
      )}
    </Router>
  );
}
