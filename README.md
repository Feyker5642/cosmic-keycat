# Cosmic KeyCat

2.5D 18-bone 8-direction interactive cosmic cat built in pure HTML5 Canvas (`~65 kB` JS, zero runtime dependencies, `0 bytes` uploaded), paired with a client-side AI paste secret guard and an enterprise right-click knowledge lookup demo.

- **Interactive Demo (Full Workbench)**: https://feyker.dev/tools/keycat/
- **Live Site Companion**: https://feyker.dev/ (desktop viewports `>= 960px`, right-click anywhere on the page to see the cat run over and poke hovered menu items)

If you are looking for a native macOS desktop cursor pet that interacts with system Finder windows, buy the original **Cat cursor** app by Bitan Paul (`@bitan_builds`). This repository is a browser-native open-source web experiment that adds local secret redaction and cited document lookup on top of an original 2.5D cosmic cat engine.

## What It Does

1. **Original 2.5D Skeletal Cosmic Cat (`src/cosmicClips.js`, `src/cosmicRig.js`, `src/cosmicRenderer.js`)**
   - 17 clips (`idle`, `walk`, `run`, `sit`, `stretch`, `leftPaw`, `rightPaw`, `bothPaws`, `purrTurn`, `spinFall`, `roll`, `sleep`, `meow`, `alarm`, `pounce`, `chomp`, `inspect`) projected across 360° / 8 directions (`→ ↘ ↓ ↙ ← ↖ ↑ ↗`).
   - 3-pass offscreen Canvas silhouette fusion + crisp pure-white die-cut sticker outline + 3D depth-occluded eyes + carved side-profile chomp silhouette (`destination-out`) + color-coded 18-bone `Show bones` X-ray.
   - Live 4×4 16-canvas `Sprite sheet` inspector (`src/sheetInspector.js`) with 8-direction compass, `0.25x / 0.5x / 1x` playback speed, and frame scrubbing.
   - Interactive playground: draggable/throwable yellow yarn ball, pitch-variable volume slider meow, right-click menu paw-poking, head-pet purr, rapid-shake dizzy flop, and `secret.env` desktop file trigger.

2. **Local 3-Layer AI Paste Secret Guard (`src/secretGuard.js`)**
   - Real `Ctrl+V` paste interception (`event.preventDefault()`) running 100% locally in the browser (`0 bytes` sent over the network).
   - **L1 Fixed Prefixes**: OpenAI, Anthropic, GitHub, AWS, Google, Slack tokens, JWT, PEM private keys, and DB URIs with credentials.
   - **L2 Checksums & Entropy**: Taiwan National ID official checksum, mobile numbers, emails, RFC1918 private IPs, and high-entropy password assignments (ignores placeholders such as `PASSWORD=example`).
   - **L3 Custom Keywords**: Local `localStorage` custom sensitive word list with reversible in-memory placeholder restoration (`<TAG_1>`).
   - When sensitive data is detected, the cosmic cat performs a parabolic `alarm → pounce → chomp` intercept before letting the user paste the redacted version.

3. **Enterprise Right-Click Knowledge Lookup Demo (`src/companyKb.js`)**
   - Highlight simulated intranet text and right-click to query de-identified ISO/pitfall cards locally.
   - Returns cited document names, page numbers, and scope boundaries — or refuses explicitly when no matching record exists (no fabricated answers).

## Quick Start

```bash
npm install
npm test
npm run dev
```

Build static bundle (`base: "./"`):

```bash
npm run build
```

## Boundaries

- Single-page browser prototype (`vite` static output); not yet packaged as a Chrome Manifest V3 extension or native desktop app.
- Enterprise KB data in `src/companyKb.js` is de-identified sample data; real deployment replaces `lookupCompanyKb()` with an authenticated intranet RAG/MCP endpoint.
- Web-page right-click interaction uses a custom DOM context menu (`contextmenu` + `preventDefault()`); browsers do not expose OS native context-menu item coordinates to web pages.

## Credits & License

- Interactive cursor-cat concept inspired by **Bitan Paul** ([`@bitan_builds`](https://x.com/bitan_builds) · *Cat cursor*).
- All code, 2.5D skeletal math, offscreen sticker shader, cosmic cat design, local DLP engine, and KB lookup demo in this repository are original implementations licensed under [MIT](./LICENSE).
