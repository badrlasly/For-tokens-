# ScopeLock Design System — Adapted from FluidVoice UI/UX DNA

Extracted via live headless Chromium inspection of `https://fluidvoice.com/` (desktop 1440×900 viewport, computed CSS & layout audit) and adapted cleanly for ScopeLock's developer-tool domain with zero copied assets, copywriting, or brand marks.

## 1. Surface Hierarchy & Color Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--canvas` | `#000000` (`rgb(0,0,0)`) | Primary obsidian page backdrop |
| `--surface-1` | `#0B0B0C` (`rgb(11,11,12)`) | Elevated workbench shell, feature & comparison panels |
| `--surface-2` | `#121215` | Input wells, code editors, table headers, segmented tracks |
| `--surface-glass` | `rgba(8, 8, 9, 0.72)` + `blur(24px) saturate(1.5)` | Sticky 72px glass navigation bar |
| `--border-hairline` | `rgba(255, 255, 255, 0.09)` | Outer card boundaries & horizontal list rules |
| `--border-strong` | `rgba(255, 255, 255, 0.16)` | Interactive input focus, active tab outlines |
| `--text-primary` | `#FFFFFF` | Primary headlines, active controls, key figures |
| `--text-secondary` | `rgba(255, 255, 255, 0.68)` | Body prose, navigation links, secondary descriptions |
| `--text-muted` | `rgba(255, 255, 255, 0.44)` | Signature dimmed second headline line, metadata, captions |
| `--cta-primary-bg` | `#FFFFFF` / text `#000000` | Single high-contrast monochrome primary button |
| `--accent-ice` | `#60A5FA` | Subtle atmospheric sheen & active focus highlights |
| `--state-ok` | `#34D399` | Cache savings, exact tokenizer confirmation, safe checks |
| `--state-warn` | `#FBBF24` | Approaching IDE limits, Gemini storage/floor warnings |
| `--state-danger` | `#F87171` | Pricing cliffs (>100K/>200K/>272K), detected secrets |

## 2. Typography Pairing & Scale

Adhering to the 2+1 font rule (expressive neo-grotesque display + clean body + tabular monospace):
- **Display**: `Plus Jakarta Sans` (weights 500, 600). Hero H1 at `clamp(2.5rem, 4.6vw, 4.25rem)` (~68px desktop), line-height `1.05`, tight tracking `-0.03em`, `text-wrap: balance`. Signature two-tone headline contrast: first clause pure `#FFFFFF`, second clause muted `rgba(255,255,255,0.44)`.
- **Body**: `DM Sans` (weights 400, 500) at `15px–16px`, line-height `1.6`, optical dark-mode spacing `+0.005em`.
- **Data & Code**: `JetBrains Mono` with `font-variant-numeric: tabular-nums` on every token count, currency figure, multiplier, and code block.

## 3. Layout Rhythm & Geometry

- **Navbar (`72px`)**: Translucent obsidian glass, strict 3-zone structure: single-line `ScopeLock` wordmark left, 5 concise single-line text links center (`Workbench`, `Rules`, `Pricing`, `Guides`, `FAQ`), 1 crisp white primary action button right (`Launch Workbench`).
- **Hero + Live Workbench**: Centered two-tone headline with subtle vertical hairline wave/grid atmospheric backdrop (pure geometric SVG/CSS, no neon glow), transitioning directly into the elevated `#0B0B0C` 24px-radius live 4-tab Workbench (`max-w-[1240px]`).
- **Card Geometry**: Single-elevation depth (`#0B0B0C` surface + `1px solid rgba(255,255,255,0.09)`), `24px` outer radius, `14px`–`12px` inner nested controls (`r_inner = r_outer - padding`), hairline `1px` horizontal dividers inside comparison lists instead of nested boxes.
- **Section Cadence**: Hero + Live Workbench -> 4-column Proof Strip -> Two-column Architecture & Comparison -> Visual Asset Studio (opt-in README/OG Card generator) -> Route Index (`/rules/*`, `/cost/*`, `/guides/*`) -> Understated Sponsor Slot -> Clean Accordion FAQ -> Quiet 4-column Footer (`py-20`).

## 4. Motion Language

- Snappy compositor-only micro-transitions (`transform`, `opacity`, `background-color`, `border-color`) settling in `150ms–200ms` via `cubic-bezier(0.16, 1, 0.3, 1)`.
- Zero scroll-blocking reveals; every control and metric is immediately reachable in the DOM.
- Respects `prefers-reduced-motion: reduce`.
