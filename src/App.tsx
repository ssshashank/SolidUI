import { Title } from "@solidjs/meta";
import { createSignal, Loading } from "solid-js";
import { SolidLoader } from "./components/_common/loader";
import { DocsSidebar } from "./inspector/DocsSidebar";
import { DocsTopbar } from "./inspector/DocsTopbar";
import { AppSoonerHost } from "./inspector/sooner";
import { useTheme } from "./reactive/createTheme";
import { Router } from "./router";
import "./App.css";

export default function App() {
  useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(false);

  return (
    <Router>
      {(props) => (
        <>
          <Title>solidUI — Component Inspector</Title>
          <div class="flex min-h-screen flex-col bg-bg-base text-text-primary md:flex-row">
            <DocsSidebar
              collapsed={sidebarCollapsed()}
              onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
            />
            <div class="flex min-w-0 flex-1 flex-col">
              <DocsTopbar
                sidebarCollapsed={sidebarCollapsed()}
                onExpandSidebar={() => setSidebarCollapsed(false)}
              />
              <main class="min-w-0 flex-1">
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
