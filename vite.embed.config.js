// 產出零依賴單檔嵌入腳本 dist/keycat-embed.js，讓任意網站一行 <script> 掛載宇宙守門貓。
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: "src/embed.js",
      name: "CosmicKeyCat",
      formats: ["iife"],
      fileName: () => "keycat-embed.js",
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
