# Contributing to ScopeLock

Thank you for helping keep ScopeLock accurate, fast, and strictly local-first.

## Architectural Invariants

1. **Zero React / DOM imports in `src/lib/engines/`**: Core engines must stay framework-agnostic TypeScript so they can power a future CLI or VS Code extension unchanged.
2. **100% Client-Side Privacy**: Do not add analytics scripts, server-side prompt storage, or external API calls on user input. Share state must remain strictly inside `#s=` hash fragments validated with `zod`.
3. **Clean-Room MIT Hygiene**: Do not copy or vendor `BUSL-1.1` or non-MIT-compatible proxy code.
4. **Research-Backed Pricing & Benchmarks**: Every change to `src/data/pricing-catalog.json` or `src/data/ide-limits.json` should cite an official pricing page or release note and include a Vitest assertion in `tests/engines/`.

## Local Development

```bash
npm install
npm test
npm run lint
npm run build
```

Open a pull request describing what changed, why it matters, and confirming `npm test`, `npm run lint`, and `npm run build` pass.
