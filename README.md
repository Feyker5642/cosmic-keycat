# Cosmic KeyCat

A zero-dependency HTML5 Canvas 2.5D sticker cat (`18` bones, `22` clips across `8` directions, dual-layer physical contact shadow, `0 bytes` uploaded) paired with a local AI paste secret guard, an enterprise right-click KB lookup demo, a live customizer studio, a single-file website widget (`~22 kB` gzipped), and an unpacked **Chrome Manifest V3 extension** for ChatGPT, Claude, Gemini, DeepSeek, Perplexity, Poe, and Grok.

- **Live Workbench**: https://feyker.dev/tools/keycat/
- **Live Site Companion**: https://feyker.dev/

Looking for a native macOS desktop cursor pet that climbs over OS Finder windows? Buy **Cat cursor** by Bitan Paul (`@bitan_builds`). This repository is for browser-native embedding, local `Ctrl+V` API-key redaction, and open-source customization without native installers or cloud servers.

---

## Live Demos

### 1. Local `Ctrl+V` Paste Secret Guard (`alarm → pounce → chomp`)
![Cosmic KeyCat paste secret guard demo](./docs/media/demo-guard.gif)

### 2. Star Laser Reticle Cursor, Cosmic Butterfly & Cardboard Box
![Cosmic KeyCat laser cursor, butterfly, and box demo](./docs/media/demo-toys.gif)

### 3. Appearance Customizer (`•‿•` face, accessories, custom coats) & One-Line Embed
![Cosmic KeyCat customizer studio and embed snippet demo](./docs/media/demo-studio.gif)

### 4. Chrome Manifest V3 Extension (Guarding ChatGPT / Claude / Gemini Locally)
![Cosmic KeyCat Chrome MV3 extension interception and popup](./docs/media/demo-mv3-extension.png)

---

## Install the Chrome Manifest V3 Extension (Local Unpacked, 0 Bytes Uploaded)

Build `dist-extension/` locally (`~98 kB` total, 9 files, zero remote scripts):

```bash
npm install
npm run build:ext
```

1. Open `chrome://extensions` in Chrome / Edge / Brave.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select `dist-extension/`.
4. Visit `chatgpt.com`, `claude.ai`, `gemini.google.com`, `chat.deepseek.com`, `perplexity.ai`, `poe.com`, or `grok.com` and paste any test secret (`sk-proj-...`, Taiwan ID, private IP, or your custom L3 words).

**Minimal permissions by design**:
- Only requests `storage` and `contextMenus` — **no `<all_urls>`, no `tabs` history read, no `webRequest`, no cloud sync**.
- Raw secret values stay strictly inside the active tab's RAM vault for optional local restoration and are never persisted to disk or transmitted anywhere.
- Right-click any highlighted text on a supported page to redact & copy locally or query your imported KB (`keycat.config.json`).

---

## Drop Into Any Website in One Line

Build the standalone bundle (`dist/keycat-embed.js`, `~64 kB` raw / `~22 kB` gzipped, zero external dependencies):

```bash
npm install
npm run build
```

Host `dist/keycat-embed.js` alongside your site and drop one tag into your HTML:

```html
<script
  defer
  src="./keycat-embed.js"
  data-coat="cosmic"
  data-face="star"
  data-accessory="halo"
  data-pointer="laser"
  data-pointer-color="cobalt"
  data-guard="true"
></script>
```

Or mount programmatically:

```js
window.CosmicKeyCat.mount({
  appearance: {
    coat: "custom", // cosmic | cobalt | nebula | ginger | matcha | custom
    customFur: "#223366",
    customAccent: "#FFF038",
    faceStyle: "ditto", // star | ditto (•‿•)
    accessory: "bow", // halo | bow | glasses | none
    earStyle: "plump", // classic | plump | tall
    scale: 1.0,
  },
  behaviour: {
    pointerMode: "laser", // laser | arrow
    pointerColor: "cobalt", // cobalt | red | gold
    autoIdle: true,
  },
  guard: {
    enabled: true,
    customWords: [{ term: "Project-Orion", alias: "CLIENT_A" }],
  },
});
```

On touch devices, narrow viewports (`< 960px`), or `prefers-reduced-motion: reduce`, the embed stays inactive automatically so reading and tapping are never obstructed.

---

## Bring Your Own Rules & Knowledge Base (`keycat.config.json`)

In the **`03 · 客製與嵌入`** tab of the workbench you can:

1. Tune coat presets or pick arbitrary custom fur/accent colors (the engine derives cel-shading rim highlights, lower-belly shade, inner contour, and eye contrast automatically).
2. Switch face styles (`star` vs. minimalist `•‿•` ditto face), accessories (`halo`, `bow`, `glasses`, `none`), ear shapes, scale, and laser-dot pointer colors.
3. **Export / Import `keycat.config.json`** containing appearance, custom L3 sensitive words, and custom KB lookup entries (`kb.customEntries`) — or share any custom appearance via `#preset=...` URL hashes.

Example custom KB entry inside `keycat.config.json`:

```json
{
  "version": 1,
  "guard": {
    "enabled": true,
    "customWords": [{ "term": "Acme-Internal", "alias": "COMPANY_A" }]
  },
  "kb": {
    "customEntries": [
      {
        "id": "SEC-001",
        "docName": "SEC-001 Production Secret Policy",
        "page": "p.4",
        "category": "Security",
        "keywords": ["SEC-001", "API key", "rotation"],
        "summary": "Rotate leaked keys immediately and never paste raw .env files into external chats.",
        "boundary": "Applies to production credentials."
      }
    ]
  }
}
```

---

## What Is Inside

1. **2.5D Skeletal Sticker Engine (`src/cosmicClips.js`, `src/cosmicRig.js`, `src/cosmicRenderer.js`)**
   - `22` clips projected across `360° / 8` directions (`idle`, `walk`, `run`, `sit`, `loaf`, `wash`, `yawn`, `stretch`, `leftPaw`, `rightPaw`, `bothPaws`, `purrTurn`, `chaseTail`, `spinFall`, `roll`, `sleep`, `meow`, `startled`, `alarm`, `pounce`, `chomp`, `inspect`).
   - Dual-layer physical contact shadow (pose-aware footprint width, tight grounded umbra, feathered ambient penumbra that softens on lift).
   - 3-pass offscreen Canvas silhouette fusion + 2-step cel shading + crisp pure-white die-cut sticker border + `Show bones` 18-bone X-ray + `22`-cell live 8-direction Sprite Sheet (`src/sheetInspector.js`).
   - Interactive toys & behaviors: yarn ball, height-shadowed fluttering cosmic butterfly, two-pass cardboard box peek, Star Laser reticle cursor (`src/cursorPointer.js`), autonomous idle theater, and right-click paw-poking menu.

2. **3-Layer Local AI Paste Secret Guard (`src/secretGuard.js`)**
   - Intercepts `Ctrl+V` locally (`0 bytes` sent over the network) and lets users paste a reversible redacted version (`<OPENAI_KEY_1>`) or override manually.
   - **L1 Fixed Prefixes**: OpenAI, Anthropic, GitHub, AWS, Google, Slack tokens, JWT, PEM private keys, and DB URIs with credentials.
   - **L2 Checksums & Entropy**: Taiwan National ID official checksum, mobile numbers, emails, RFC1918 private IPs, and high-entropy password assignments (ignores placeholders such as `PASSWORD=example`).
   - **L3 Custom Keywords**: User-defined sensitive terms persisted locally and importable via `keycat.config.json`.

3. **Enterprise Right-Click Knowledge Lookup (`src/companyKb.js`)**
   - Highlights simulated intranet text and right-clicks to query built-in de-identified ISO/ops cards plus any imported `kb.customEntries`.
   - Returns cited document names, page numbers, and scope boundaries — or refuses explicitly when no match exists.

---

## Development & Tests

```bash
npm install
npm test          # 11 unit tests covering DLP, 22x8 skeletal projection, toys, KB, config & MV3 manifest
npm run dev       # local workbench dev server
npm run build     # builds dist/index.html + standalone dist/keycat-embed.js
npm run build:ext # builds unpacked Chrome Manifest V3 extension into dist-extension/
npm run build:all # builds workbench + embed widget + Chrome MV3 extension
```

## Current Boundaries

- **Unpacked Chrome MV3 distribution**: Ready to load via `chrome://extensions` (Developer mode → Load unpacked). Not published to the Chrome Web Store yet.
- **Live AI site compatibility**: Tested end-to-end in headless Chromium (`--load-extension=dist-extension`) on ProseMirror-style `contenteditable` editors and `<textarea>` inputs; individual third-party AI web apps occasionally change editor internals, which may require fallback insertion checks.
- **Right-click menus**: Browser pages use custom DOM menus (`contextmenu` + `preventDefault()`); the MV3 extension registers native browser `contextMenus` entries for local redaction and KB lookup.

## Credits & License

- Interactive cursor-cat concept inspired by **Bitan Paul** ([`@bitan_builds`](https://x.com/bitan_builds) · *Cat cursor*).
- All 2.5D skeletal math, sticker cel-shading renderer, customizer schema, embed widget, local DLP engine, and KB lookup code in this repository are original implementations licensed under [MIT](./LICENSE).
