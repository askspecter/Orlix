# Orlix — CLAUDE.md

## Project Overview
Orlix is an AI-powered analytics platform for **X Layer** (OKX's L2, chain ID 196). Live at orlix.xyz.

> **Rebrand (2027-01-01b) — Monochrome:** Owner replaced the lime-green identity with a
> **monochrome black / white / silver-gray** system (matching a new minimalist logo + "ORLIX."
> wordmark they provided). **No lime green anywhere** (`#CFF605` and its family are fully removed).
> - Accent `#CFF605`→`#FFFFFF` (white); `--ember`/`--ember-hot`→white, `--violet`→gray `#a6a6ae`,
>   `--ok`→gray `#d4d4d4` in `assets/cinematic/cinematic.css`. WebGL backdrop (`gl.js`) rim-light
>   `vec3` flipped from green→silver/gray. Emerald success green, blue links, and stray yellow/orange
>   accents also desaturated to gray. Reds kept (loss/down indicators only).
> - `app.html`: the 3 **brand** terminal themes (`orlix` [default], `dark`, `noir-glass`) are now
>   fully monochrome; the lime `.ascii-banner` "ORLIX" hero → white→gray ramp. The ~20 **famous
>   opt-in editor-theme presets** (Dracula, Monokai, One Dark, …) are left authentic (they contained
>   no lime after the sweep) — only their forced-lime `orange` slot was neutralized.
> - `zero.html` terminal: lime removed; its other selectable theme hues (blue/purple/CRT) left as a
>   feature.
> - **Logo/icons replaced** with the owner-supplied mark (black `>_` broken-circle): `favicon.ico`,
>   `icon-192/512.png`, `apple-touch-icon.png`, `orlix-logo.png`, `assets/nft/orlix-mark.png`
>   (rendered black-on-white for crispness on any bg); `logo.svg` badge `#C6F135`→`#FFFFFF`.
>   `orlix-wordmark.png` + `orlix-wordmark-light.png` replaced with the supplied "ORLIX." wordmark.
> - Still TODO if owner wants 100% grayscale: the opt-in editor presets + small red/amber status
>   accents still carry color (kept intentionally). Branch: `claude/orlix-logo-colors-update-f0jgxp`.

> **Migration (2027-01-01) — Robinhood Chain → X Layer:** Orlix moved off **Robinhood Chain** to
> **X Layer** (OKX L2). Owner's intent: launch on X Layer, remove every Robinhood Chain reference,
> and drop the leftover token/NFT that lived on Robinhood. Because Orlix's contracts were deployed
> on Robinhood Chain (and do not exist on X Layer), all the **on-chain frontend features were
> deleted**, not ported:
> - Deleted pages: `nft.html` (Agent mint), `launcher.html`, `curve.html`, `floor.html`,
>   `agents.html` (Agent Wallets), `agent.html`, `box.html` (Agent Box), `certificate.html`,
>   `distributions.html`, `amm.html` (NFT AMM), `seed.html`, `stock.html` (Stock Desk).
> - Deleted assets: `assets/nft/phase2/` (1,079 metadata + images), `assets/nft/app.css`,
>   `assets/nft/wallet.js`, the NFT preview images (`orlix-1..9.png`, `orlix-grid.png`,
>   `orlix-animated.gif`), `assets/nft/tokens.js`, `assets/nft/reward-proofs.json`, `wallet-dist/`.
> - Deleted backend: `api/launch.js`. Removed its route + all deleted-page routes from `vercel.json`.
> - **Deleted `contracts/*.sol`** (all 9 Solidity sources). NFT + launcher are confirmed not
>   needed going forward, so no relaunch is planned and the contract sources were removed too.
>   (Recoverable from git history if ever needed.)
> - `index.html` homepage: removed the "Agent Economy" section + menu links to the deleted features;
>   hero/chain copy rebranded to X Layer.
> - Chain config rebranded across kept files (app.html, dashboard.html, chat.js, x402.js,
>   _token-search.js, _orlix-tier.js, auth.js, _keyboard.js, preloader.js, docs): chain ID
>   `4663`→`196`, hex `0x1237`→`0xc4`, RPC→`https://rpc.xlayer.tech`, explorer→`https://www.oklink.com/xlayer`,
>   native currency **ETH→OKB**, DexScreener slug `robinhood`→`xlayer`, copy "Robinhood Chain"→"X Layer".
> - Color: folded the off-brand OKX-blue onchain-tools theme in `app.html` (and the keyboard avatar
>   gradient) into the brand lime `#CFF605`/black, to match the logo.
> - **Still-dormant legacy (NOT removed):** the x402 premium `$ORLIX` tier plumbing
>   (`api/_orlix-tier.js`, `api/x402.js` wallet handler) still reads an `$ORLIX` balance — that token
>   isn't live on X Layer, so it reads 0 / free tier. Left as-is; remove when the tier system is
>   reworked. Also pre-existing **Base**-era Uniswap/lending tool definitions remain in `chat.js`
>   (separate legacy, out of scope for this migration).

> **Rebrand (2026-08-15):** Orlix relaunched on **Robinhood Chain only**. Base, B20, Arbitrum,
> and the `$ORLIX` token were fully removed from the site — pages, backend chain configs, and
> marketing copy. New brand identity: black terminal-`>_` mark on lime-green `#CFF605`; the site
> accent flipped from orange (`#F07830`) to that green everywhere. Deleted pages: b20-studio,
> b20-demo, b20-names, b20-policy, neural-map (Base City), token, bridge, hype, montage,
> agentic-flow. Deleted backend: `api/b20-*.js`, `contracts/`, `b20-skills/`. The app's token
> gate is opened (the gating token isn't live on Robinhood yet). Some backend premium plumbing
> (`api/_orlix-tier.js`, x402 wallet handler) still references the legacy `$ORLIX`-on-Base tier
> contract — left as-is until the new Robinhood token exists.

## Repository Structure
```
/
├── api/                    # Vercel serverless functions
│   ├── b20-skill.js        # B20 token deployment API
│   ├── b20-tokens.js       # Recently deployed B20 tokens
│   ├── b20.js              # B20 standard info
│   ├── b20-ai.js           # AI-assisted B20 config
│   ├── analyze.js          # Token analysis (DexScreener + Basescan)
│   ├── chat.js             # AI chat (Claude)
│   ├── search.js           # Token search
│   ├── token-search.js     # Enhanced token lookup
│   ├── bankr-tokens.js     # Bankr ecosystem tokens
│   ├── gallery.js          # NFT/media gallery
│   ├── music.js / song.js  # AI music generation
│   ├── ping.js             # Health check
│   ├── auth.js             # Authentication
│   ├── x402.js             # x402 payment protocol
│   ├── x402-analyze.js     # Premium token analysis
│   ├── x402-chat.js        # Premium AI chat
│   ├── x402-market.js      # Premium market data
│   ├── x402-wallet.js      # Premium wallet analytics
│   ├── x402-b20.js         # Premium B20 deployment
│   └── x402-song.js        # Premium music generation
│
├── *.html                  # Frontend pages (vanilla HTML/CSS/JS)
│   ├── index.html          # Cinematic homepage (Awwwards-style scroll film)
│   ├── dashboard.html      # Dashboard — Base ecosystem overview (old index, served at /dashboard)
│   ├── neural-map.html     # Base City 3D visualization (Three.js)
│   ├── b20-studio.html     # B20 token deployment UI
│   ├── app.html            # Token analytics app
│   ├── api-docs.html       # API documentation
│   ├── docs.html           # Platform docs
│   ├── changelog.html      # Version history
│   ├── token.html          # Token detail page
│   └── agentic-flow.html   # Agentic flow visualization
│
├── .github/
│   └── workflows/
│       └── sync-opensource.yml   # Auto-sync to tylerbroqs/orlixai
│
├── vercel.json             # Vercel routing + function config
└── package.json
```

## Key Technical Details

### B20 Token Standard
- Precompile address: `0x4200000000000000000000000000000000000B20`
- Factory address: `0xB20f000000000000000000000000000000000000`
- Activation Registry: `0x8453000000000000000000000000000000000001`
- Network: Base Mainnet only (chain ID 8453, hex `0x2105`) — LIVE since Beryl hardfork (2026-07-09 22:00 UTC)
- RPC: mainnet `https://mainnet.base.org`
- Deploy via: `createB20(variant, salt, params, initCalls)` — requires Base Foundry (`base-forge`, `base-cast`, `base-anvil`)
- Docs: https://docs.base.org/apps/guides/launch-a-b20-token

### Base City (`/neural-map.html`)
- Three.js r128 (non-module, CDN)
- 15×15 grid, BLOCK=18, STREET=12, CELL=30
- MeshPhongMaterial + emissiveMap for window glow
- UnrealBloomPass disabled on mobile
- Scene layout: peninsula city — ocean wraps the front (+Z) and left (-X) sides, snowy mountains on +X/-Z, river + bridges on the +X flank
- Two ocean planes (front sea + left bay) share one wave function sampled in WORLD space so the seam at z=170 / x=-170 stays invisible
- Full moon at (600, 180, -520), `fog:false` on its material (beyond the FogExp2 falloff it vanishes otherwise); sized for the default camera pose
- UFO saucer patrols above downtown; tractor beam + underglow are night-only (toggled alongside searchlights in `toggleDayNight`)
- Intro camera: start (30,190,330) → end (15,125,275) — aerial framing that shows the whole peninsula

### X Layer Integration (migrated from Robinhood Chain 2027-01-01)
- Chain ID: 196 (hex `0xc4`)
- RPC: `https://rpc.xlayer.tech`
- Explorer: `https://www.oklink.com/xlayer`
- Network type: OKX L2 (Polygon CDK zkEVM), **OKB** native currency
- DexScreener chain ID: `'xlayer'` (used in API filters)
- Supported in: `chat.js` (`CHAINS.xlayer`, `SUPPORTED_CHAINS`, `CHAIN_LABELS`, `chainOf`), `x402.js` (`validPair`, `XLAYER_RPC`), `_token-search.js` (`SUPPORTED`), `_orlix-tier.js`, `auth.js`, `app.html` (`#pgChainSel` single option `xlayer`, `wallet_addEthereumChain` with OKB), `dashboard.html`, `index.html`
- Onchain read tools in `chat.js` keep their legacy `base_get_*` names but target X Layer via the `chain` param (default `xlayer`); native-balance result key is now `balance_okb`. Write-action tool defs (Uniswap swap) are pre-existing Base-era legacy, untouched by this migration.
- To add another chain later: extend `SUPPORTED_CHAINS`/`CHAIN_LABELS`/`CHAINS` + add a `#pgChainSel` option.

### Arbitrum Integration (added July 2026) — ⚠️ SUPERSEDED
> Historical. As of the 2027-01-01 X Layer migration the live chain is **X Layer only**
> (`SUPPORTED_CHAINS = new Set(['xlayer'])`). Base/Arbitrum/Robinhood are no longer wired in.
> Kept below for context on the multi-chain pattern.
- Arbitrum One: chain 42161, RPC `https://arb1.arbitrum.io/rpc`, explorer `https://arbiscan.io`, DexScreener id `'arbitrum'`
- **Analytics/search** (DexScreener): `chat.js` (dexscreener_search/token), `_token-search.js`, `x402.js`, `app.html`
  - Multi-chain via set/label map, not chained ternaries:
    - `chat.js`: `SUPPORTED_CHAINS = new Set(['base','robinhood','arbitrum'])` + `CHAIN_LABELS`
    - `_token-search.js`: `SUPPORTED` set gates the `?chain=` query param
    - `x402.js`: `validPair()` allows base/robinhood/arbitrum
- **Onchain reads** (`chat.js` base_get_*/base_erc20_info tools): now chain-aware via a `chain` input param.
  - `CHAINS` config (base/arbitrum/robinhood: id, name, rpc, explorer, bridge) + `chainOf(input)` helper
  - `rpc(method, params, url)` takes an RPC url (defaults BASE_RPC); each tool resolves `chainOf(input)` and uses `c.rpc`/`c.name`/`c.id`
  - Tool schemas expose `chain: enum['base','arbitrum','robinhood']`; **write-actions (uniswap swap, B20 deploy) stay Base-only**
- **UI**: `app.html` has `#pgChainSel` dropdown (Base/Arbitrum/Robinhood), persisted in `localStorage['orlix-pg-chain']`, injected into the chat system prompt as the default chain for onchain tool calls
- Marketing copy updated: `index.html`, `dashboard.html` now say "Base · Robinhood · Arbitrum"
- To add another chain later: add to `SUPPORTED_CHAINS`/`CHAIN_LABELS`/`CHAINS` + `#pgChainSel` option
- NOTE: `/api/analyze` no longer exists (consolidated out under Vercel's 12-fn limit); the app's live multi-chain path is the AI chat's DexScreener + onchain tools. `token.html` stays Base-only.

### Cinematic Homepage (`/index.html`, added July 2026)
- Awwwards-style scroll film: preloader → hero → manifesto → horizontal "reel" → 3D depth descent → finale → film credits
- Stack: GSAP 3.12 + ScrollTrigger + Lenis (self-hosted in `assets/cinematic/vendor/`), Motion (vanilla Framer Motion sibling, dynamic import with hand-rolled spring fallback), raw WebGL fragment shader backdrop (`gl.js` — eclipse rim-light: black field, ember arc glows hugging corners + hairline diagonals, mouse light, scroll-driven grade ember→violet; NOT smoke/clouds, per owner request)
- Modules in `assets/cinematic/js/`: app.js (orchestrator), scenes.js (all ScrollTrigger scenes), gl.js, cursor.js, preloader.js, menu.js, tilt.js, magnetic.js, utils.js
- Terminal-agent theme: ALL type is JetBrains Mono (400/500/600, self-hosted latin subset in `assets/cinematic/fonts/`) — no display face. Boot-sequence preloader, shell-prompt hero with typewriter, terminal-window card chrome, scramble/decode text effects (utils.js), CRT scanlines
- Gotchas: ScrollTriggers below the reel pin must be created AFTER the pin (chapter indicator/progress are created last in scenes.js); don't combine CSS `translateY(%)` initial states with GSAP `yPercent` (px component gets baked in — set initial state via gsap.set instead)
- Old dashboard preserved: `dashboard.html`, routed at `/dashboard` via vercel.json
- Degrades gracefully: prefers-reduced-motion → static layout; missing vendor JS → plain readable page; noscript CSS unwinds pinned scenes

### Token Livestreaming (added July 2026)
- Token creators can go **live from the browser** on their token dashboard (b20-studio.html); viewers watch inline.
- Provider: **Livepeer** (`LIVEPEER_API_KEY`). Creator broadcasts via **WebRTC/WHIP** (getUserMedia → SDP offer POST to `https://livepeer.studio/webrtc/{streamKey}`); viewers play **HLS** (`https://livepeercdn.studio/hls/{playbackId}/index.m3u8`) via hls.js (CDN) or Safari-native.
- Backend: `api/b20-skill.js` actions `stream_create` (creator-only; binds first-claimant wallet as owner in Redis `stream:{tokenLower}`, returns secret streamKey + whipUrl + playbackId) and `stream_status` (public; queries Livepeer `isActive`). No new Vercel function (folded into b20-skill).
- Frontend: `#dmLiveWrap` section atop the dashboard MAIN column; `loadStream()` polls status every 15s, `toggleGoLive()`/`whipPublish()` broadcast, `startViewer()` plays HLS, `_liveReset()` on close. hls.js loaded via CDN in b20-studio.html.
- Livepeer endpoint hostnames are constants (`_lpWhip`/`_lpHls`) — verify against current Livepeer docs if they change.
- **Setup**: (1) create a Livepeer Studio account + API key → set `LIVEPEER_API_KEY` in Vercel; (2) optional subdomain `b20.orlixai.xyz` is a Vercel domain-alias config (points at the same deployment; no code change needed).
- Not yet built: live chat, viewer counts, recording/VOD, moderation controls.

### B20 Studio (`/b20-studio.html`)
- Chain ID comparison must be case-insensitive (MetaMask returns lowercase hex)
- EIP-1559 gas: always pass `maxFeePerGas` + `maxPriorityFeePerGas` from API
- Devnet gas floor: 1 gwei minimum when baseFee = 0

### Open Source Sync
- Workflow: `.github/workflows/sync-opensource.yml`
- Source: `aureliusai-code/orlix` main branch
- Target: `tylerbroqs/orlixai` main branch
- Requires secret: `TYLERBROQS_PAT` in aureliusai-code/orlix settings

## Environment Variables

```env
# AI
ANTHROPIC_API_KEY=
BANKR_LLM_KEY=
MIMO_API_KEY=          # Mimo (api.xiaomimimo.com) — primary chat engine
VENICE_API_KEY=        # Venice (api.venice.ai) — uncensored, open-source, no data retention

# Blockchain
BASESCAN_API_KEY=

# B20 Agent Deploy (custodial, Turnkey-signed) — /api/b20-skill?action=agent_deploy
TURNKEY_API_PUBLIC_KEY=   # P-256 API key public (from Turnkey dashboard)
TURNKEY_API_PRIVATE_KEY=  # P-256 API key private (shown once — save it)
TURNKEY_ORGANIZATION_ID=  # Turnkey org / sub-org id
TURNKEY_SIGN_WITH=        # signer wallet ETH address (fund with ETH on Base for gas)
B20_AGENT_ALLOWLIST=      # comma-separated agent keys allowed to deploy (fail-closed)
B20_AGENT_DAILY_LIMIT=    # optional, max deploys per rolling 24h (default 25) — gas-drain cap

# State
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Livestreaming (token creators go live on the dashboard) — /api/b20-skill stream_* actions
LIVEPEER_API_KEY=      # Livepeer Studio API key; without it the Go Live UI stays hidden
```

## Deployment
- Platform: Vercel (auto-deploy from main branch of aureliusai-code/orlix)
- Domain: orlix.xyz
- Function timeout: most endpoints 10s, b20-skill/telegram 30-60s

## Common Commands
```bash
# Push changes
git add -A && git commit -m "..." && git push origin main

# Check deployment
# Vercel auto-deploys on push to main
```

## Session History
- `session_01EQsBP8bax8HwLDVovqZxYx` — Added Robinhood Chain (mainnet July 1 2026) to analytics/search/chat. Files: analyze.js, chat.js, token-search.js, x-agent.js, x402.js, x402-market.js, app.html, index.html. Created video animation (later removed). B20 files NOT touched.
- `session_01Dhpc62Y19RJMuV1gFB1hmh` — Continuation of Robinhood Chain integration. Updated CLAUDE.md with persistent memory.
- `session_01RwaoCkty8pyct6jvvJenAn` — Base City scene revamp to match design mock: peninsula terrain (ocean wraps +Z and -X), river/bridges mirrored to +X flank, second ocean plane + shore/foam/reflection for the left bay, ships split across both waters, waterfront piers with lamps, bigger full moon repositioned upper-right, UFO with night-only tractor beam, aerial intro end pose. File: neural-map.html only.
- `session_01RKMQuccsPyPAroZDB3eV6g` — Built cinematic Awwwards-style homepage (new index.html + assets/cinematic/). Old dashboard moved to dashboard.html (/dashboard route added to vercel.json). Self-hosted GSAP/ScrollTrigger/Lenis/Motion + Syne/JetBrains Mono fonts. Branch: claude/orlix-cinematic-website-f8zbid.
- `session_01HPyQG1dNFKzZQeCRpX34pW` — Added Venice (api.venice.ai) as an uncensored LLM provider. New `venice-*` route in chat.js (OpenAI-compatible, streaming + non-streaming, `VENICE_API_KEY`) + "Venice Uncensored" (`venice-uncensored`) added to the PROVIDERS model dropdown in app.html. Router in chat.js now: mimo→xiaomimimo, venice→venice.ai, claude→bankr(Anthropic+MCP), else→bankr(OpenAI). Branch: claude/b20-mau-orlix-status-6ny1wr.
- `session_019RuiJLRR2nBZGBVnU8JH88` — **Robinhood Chain → X Layer migration** (see Migration note at top). Deleted the 12 on-chain pages (nft/launcher/curve/floor/agents/agent/box/certificate/distributions/amm/seed/stock), `assets/nft/phase2` + NFT-suite assets, `api/launch.js`, and (follow-up, once NFT/launcher confirmed not needed) all `contracts/*.sol`; cleaned `vercel.json` routes. Rebranded all kept files to X Layer (chain 196/`0xc4`, RPC rpc.xlayer.tech, explorer oklink.com/xlayer, native OKB, DexScreener `xlayer`); reworked `index.html` (dropped Agent Economy section + dead menu links). Color: OKX-blue onchain theme in app.html + keyboard avatar gradient folded into brand lime `#CFF605`. Dormant `$ORLIX` tier plumbing + Base-era swap tool defs left untouched. Branch: claude/orlix-logo-colors-update-f0jgxp.
