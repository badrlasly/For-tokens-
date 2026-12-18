# Security Policy

## Privacy Architecture

ScopeLock is a static, 100% client-side web application:
- Pasted prompts, IDE rules files, MCP JSON configs, and payloads stay strictly in browser memory.
- Tokenization runs locally inside a dedicated Web Worker (`js-tiktoken`).
- Shareable URLs store compressed state only in the URL hash fragment (`#s=...`), which browsers do not transmit to servers.
- A built-in local regex secret scanner warns users before copying or sharing if API keys, JWTs, Bearer tokens, PEM keys, or database connection URIs are detected.

## Reporting a Vulnerability

If you discover a security issue (such as XSS in state hydration, unsafe regex backtracking/ReDoS in `secret-scanner.ts` or `folklore-patterns.json`, or supply-chain dependency risks), please report it privately via GitHub Security Advisories or email `sponsors@scopelock.dev` instead of opening a public issue.
