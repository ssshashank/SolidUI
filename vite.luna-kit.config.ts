import tailwindcss from "@tailwindcss/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

// bun run build:luna-kit  ->  dist-luna-kit/luna-kit.js + luna-kit.css (the real solidUI components for Luna's docs site)
export default defineConfig({
  plugins: [solid({ extensions: [".jsx", ".tsx"] }), tailwindcss()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    target: "esnext",
    outDir: "dist-luna-kit",
    copyPublicDir: false,
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: "src/luna/kit-entry.ts", formats: ["es"], fileName: () => "luna-kit.js" },
    rollupOptions: { output: { assetFileNames: "luna-kit[extname]" } },
  },
});
