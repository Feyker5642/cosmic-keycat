// 建置 Cosmic KeyCat Chrome Manifest V3 擴充套件至 dist-extension/（可直接於 chrome://extensions 載入未封裝）。
// 誰呼叫：npm run build:ext；先打包 content.js 與 popup.js 為無外連 IIFE，再複製 manifest、樣式與 PNG 圖示。

import fs from "node:fs";
import path from "node:path";
import { build } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const extSrc = path.join(root, "extension");
const outDir = path.join(root, "dist-extension");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, "icons"), { recursive: true });

async function bundleEntry(entryFile, outName, globalName) {
  await build({
    configFile: false,
    root,
    logLevel: "warn",
    build: {
      outDir,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: path.join(extSrc, "src", entryFile),
        name: globalName,
        formats: ["iife"],
        fileName: () => outName,
      },
      rollupOptions: {
        output: { inlineDynamicImports: true },
      },
    },
  });
}

await bundleEntry("content.js", "content.js", "CosmicKeyCatContent");
await bundleEntry("popup.js", "popup.js", "CosmicKeyCatPopup");

for (const [srcRel, dstRel] of [
  ["manifest.json", "manifest.json"],
  ["popup.html", "popup.html"],
  ["src/background.js", "background.js"],
  ["src/popup.css", "popup.css"],
]) {
  fs.copyFileSync(path.join(extSrc, srcRel), path.join(outDir, dstRel));
}

for (const size of [16, 48, 128]) {
  const iconFile = path.join(extSrc, "icons", `icon-${size}.png`);
  if (!fs.existsSync(iconFile)) {
    throw new Error(`Missing extension icon: ${iconFile}`);
  }
  fs.copyFileSync(iconFile, path.join(outDir, "icons", `icon-${size}.png`));
}

const files = fs.readdirSync(outDir, { recursive: true }).filter((f) => fs.statSync(path.join(outDir, f)).isFile());
console.log(`[build:ext] Built Chrome MV3 extension in dist-extension/ (${files.length} files):`);
for (const f of files) {
  const sz = fs.statSync(path.join(outDir, f)).size;
  console.log(`  - ${f} (${(sz / 1024).toFixed(1)} kB)`);
}
