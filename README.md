<div align="center">

# ScopeLock

**Not another prompt shortener. Lock the loop, keep the cache.**

An open-source, 100% client-side **Context & Loop Control Workbench** grounded in late-2026 tokenization, KV-cache billing, and coding-agent loop economics.

[![License: MIT](https://img.shields.io/badge/License-MIT-white.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)](./tsconfig.json)
[![Local-First](https://img.shields.io/badge/Privacy-100%25%20Client--Side-10b981.svg)](#privacy-guarantee)
[![Zero Backend](https://img.shields.io/badge/Backend-Zero%20API%20Calls-000000.svg)](#architecture)

[Live Workbench](https://scopelock.dev) · [Design System](./docs/design-system.md) · [Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md)

<!--
  Demo Asset Slot:
  Drop a 10-15s GIF or desktop screenshot at docs/assets/scopelock-demo.gif showing:
  1. Scrubbing folklore from a raw prompt -> Primacy-to-Recency locked output
  2. Clicking "Simulate 10 turns -> 4 turns" -> $0.3421 dropping to $0.1535 (-55.1%)
  Then uncomment:
  ![ScopeLock Workbench Demo](./docs/assets/scopelock-demo.gif)
-->

</div>

---

## Why This Exists (Not Another Prompt Shortener)

In two individual 30-day developer coding audits, **97%–98% of total tokens were cache reads**, not fresh user prompt tokens. Trimming 150 words from Turn 1 barely moves the bill (~0.1%), whereas letting an unscoped agent wander for 10 turns or busting a 40K-token prompt cache mid-session multiplies cost quadratically.

**Modeled Benchmark — Claude Sonnet 5.5** (`S = 40,000`, `u0 = 250`, `u_tool = 4,000`, `r = 800`, `N = 10`, 5m cache write `1.25x`, read `0.05x`):

| Scenario | Turns | Total Input | Session Cost | vs Baseline |
| :--- | ---: | ---: | ---: | ---: |
| **Baseline Cached** | 10 | 618,500 | **$0.3421** | Baseline |
| **No Caching (Stateless)** | 10 | 618,500 | **$1.3170** | `+284.9%` |
| **Trim User Prompt Only (-150 tok)** | 10 | 617,000 | **$0.3416** | `-0.1%` |
| **Defer MCP Schemas (-20K tok)** | 10 | 418,500 | **$0.2741** | `-19.9%` |
| **Scope-Locked (`u0=400`, `N=4`, `u_tool=1500`, `r=600`)** | 4 | 174,200 | **$0.1535** | **`-55.1%`** |
| **Turn-6 Cache Bust (1 prefix mutation)** | 10 | 618,500 | **$0.4848** | `+41.7%` |

*(Verified deterministically in `tests/engines/loop-simulator.test.ts`.)*

---

## Core Modules

1. **Scope-Lock Prompt Builder (`src/lib/engines/scope-lock.ts`)**: Detects and annotates exploratory folklore linked to wasted branching (`arXiv:2608.01347v2`), then assembles a primacy-to-recency prompt (`Goal` → `Scope` → `Constraints` → `Verify` → `Output` ending in `be brief.`) with a 1-click handoff to the Loop Simulator.
2. **Turn-1 & Rules/MCP Tax Auditor (`src/lib/engines/tax-auditor.ts`)**: Audits `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `.cursor/rules/*.mdc`, and MCP configs against IDE caps (Antigravity 20K tokens, Cursor <200w always-apply, Windsurf/Devin 12K/6K chars), MCP schema bloat (`>=10` tools / `>10K` tokens), Gemini 4's `4,096`-token cache floor, dynamic cache-busters, and leaked credentials.
3. **Lossless Payload Cleaner (`src/lib/engines/payload-cleaner.ts`)**: Safe JSON minification (~44%–47% reduction, leaves invalid JSON untouched), reversible RFC-4122 UUID aliasing (`$1`, `$2` + decode map), and Unicode NFD → NFC normalization (reclaiming the FLORES-200 +18.22% Arabic/accented NFD tax on `o200k_base`). Zero lossy code compression by default.
4. **Quadratic Loop Cost & Cliff Simulator (`src/lib/engines/loop-simulator.ts`)**: Implements exact stateless quadratic growth alongside turn-by-turn KV-cache writes/reads, date-aware Dec 2026 → Jan 1 / Jan 12, 2027 switches, long-context cliffs (Haiku 5.5 5x `>100K`, Gemini 3.1 Pro `>200K`, GPT-6 `>272K`), cache break-even turn indicators, and Gemini 3.x explicit hourly storage warnings.

---

## Architecture

```mermaid
flowchart LR
  UI["Workbench UI (React + Tailwind)"] --> Engines["Pure Core Engines\nsrc/lib/engines/*.ts\n(Zero React / DOM imports)"]
  UI --> Worker["Web Worker\nsrc/workers/tokenizer.worker.ts\n(js-tiktoken + requestId cancel)"]
  UI --> Hash["LZ-String + Zod\nsrc/lib/share-state.ts\n(URL #s= hash only)"]
  Engines --> Catalogs["Static JSON Catalogs\nsrc/data/*.json"]

  subgraph BrowserBoundary["100% Browser Memory — Zero Server / Zero LLM API Calls"]
    UI
    Engines
    Worker
    Hash
    Catalogs
  end
```

---

## Quickstart

```bash
npm install
npm run dev      # Start local dev server on http://localhost:3000
npm test         # Run Vitest unit suite across all pure core engines
npm run lint     # TypeScript strict check (tsc --noEmit)
npm run build    # Static production bundle for Vercel / Cloudflare Pages / Netlify
```

---

## Project Tree

```text
src/
├── config/site.ts                  # Single source of truth: brand, repo URL, sponsor email
├── data/
│   ├── pricing-catalog.json        # Date-aware Dec 2026 + Jan 1 / Jan 12, 2027 tiers
│   ├── ide-limits.json             # Antigravity, Cursor, Claude Code, Devin/Windsurf, Copilot
│   ├── folklore-patterns.json      # arXiv:2608.01347v2 exploratory prompt phrases
│   └── demo-presets.ts             # Pre-loaded live workbench presets
├── lib/
│   ├── engines/                    # 100% pure TypeScript (CLI / VS Code extension ready)
│   │   ├── types.ts
│   │   ├── scope-lock.ts
│   │   ├── tax-auditor.ts
│   │   ├── payload-cleaner.ts
│   │   ├── loop-simulator.ts
│   │   ├── secret-scanner.ts
│   │   └── tokenizer-client.ts
│   └── share-state.ts              # lz-string + zod #s= fragment codec
├── workers/tokenizer.worker.ts     # Dedicated js-tiktoken off-thread worker
├── components/                     # Layout, landing sections, 4 workbench tabs, shared controls
└── pages/                          # /rules/[ide], /cost/[model], /guides/[slug]
tests/engines/*.test.ts             # Vitest mathematical & fixture assertions
docs/design-system.md               # Extracted visual design specification
```

---

## Privacy Guarantee & Tokenizer Honesty

- **Zero backend, zero telemetry**: Pasted prompts, rules files, and MCP schemas never leave browser memory. Shareable links use `#s=` hash fragments only (never query strings). A local regex pre-check warns before copying or sharing if API keys, JWTs, Bearer tokens, private keys, or database URIs appear.
- **Exact vs Estimated token counts**:
  - **OpenAI (`cl100k_base`, `o200k_base`, `o200k_harmony`)**: Exact local BPE counts via `js-tiktoken`, labeled **Exact (js-tiktoken)**.
  - **Anthropic & Google**: Neither provider publishes an offline tokenizer. ScopeLock displays a clearly labeled **Estimated** range (accounting for Claude 4.7+/5.x emitting ~30% more tokens than older Claude releases) paired with a 1-click expandable `curl` snippet for Anthropic's `/v1/messages/count_tokens` or Google's `:countTokens` API.

---

## V2 Roadmap

- **Offline Claude Code JSONL Session Analyzer**: Drag-and-drop local `.jsonl` transcripts with streaming usage deduplication grouped by `(message_id, request_id)` taking `max()` per token counter—eliminating the 2.47x output and 2.13x cache-read inflation seen in naive log summers.
- **Standalone CLI & VS Code Extension**: Re-export `src/lib/engines/` as `@scopelock/core` for pre-commit `AGENTS.md` / `.cursor/rules` linting in CI.
- **Custom Catalog Diffing**: Import internal enterprise negotiated rates locally via browser JSON drop.

---

## License

[MIT](./LICENSE) — Clean-room TypeScript implementation. No `BUSL-1.1` code or proprietary proxies bundled.
