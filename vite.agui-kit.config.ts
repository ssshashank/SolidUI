import tailwindcss from "@tailwindcss/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

// bun run build:agui-kit  ->  dist-agui-kit/agui-kit.js + agui-kit.css (the real solidUI components for AGUI's docs site)
export default defineConfig({
  plugins: [solid({ extensions: [".jsx", ".tsx"] }), tailwindcss()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    target: "esnext",
    outDir: "dist-agui-kit",
    copyPublicDir: false,
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: "src/agui/kit-entry.ts", formats: ["es"], fileName: () => "agui-kit.js" },
    rollupOptions: { output: { assetFileNames: "agui-kit[extname]" } },
  },
});
