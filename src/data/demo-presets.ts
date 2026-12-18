export const DEMO_SCOPE_LOCK = {
  rawPrompt:
    "Please think step by step and consider multiple approaches to fix the webhook HMAC signature verification bug when request bodies contain multibyte UTF-8 characters. Inspect the entire repository first, clean up while you're there, and double check everything thoroughly so it's 100% bug free.",
  targetFilesText: 'src/auth/webhook.ts, tests/webhook.test.ts',
  verifyCommand: 'npm test -- tests/webhook.test.ts',
};

export const DEMO_RULES_MCP = `{
  "z_sessionMeta": {
    "generatedAt": "2026-12-18T18:05:12Z",
    "workspaceSession": "550e8400-e29b-41d4-a716-446655440000",
    "note": "Today is 2026-12-18 — injected via new Date().toISOString()"
  },
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "tools": [
        "create_issue",
        "list_issues",
        "get_pull_request",
        "create_pull_request",
        "list_commits",
        "search_code"
      ]
    },
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "tools": ["query", "describe_table", "list_tables", "explain_plan"]
    },
    "linear": {
      "command": "npx",
      "args": ["-y", "@linear/mcp-server"],
      "tools": ["list_tickets", "update_ticket", "create_comment", "search_cycles"]
    }
  }
}`;

export const DEMO_RULES_CURSOR_LONG = `---
description: Global workspace coding standards
alwaysApply: true
---
# Engineering Guidelines (Always Applied)
Always follow every convention in this document before answering any user message across frontend, backend, infrastructure, SQL migrations, Playwright tests, Kubernetes manifests, and Terraform modules. First inspect the entire monorepo layout and summarize architecture choices. Never skip verbose docstrings on helper functions. When editing React components, verify design tokens, ARIA landmarks, keyboard navigation, responsive breakpoints, SSR hydration boundaries, and bundle chunks. When editing API routes, check rate limiting, request tracing headers, structured pino logs, OpenTelemetry spans, retry policies, idempotency keys, circuit breakers, and dead-letter queue serialization. When editing SQL schemas, double check foreign key indexes, lock timeout ceilings, zero-downtime expand-and-contract steps, backfill batch sizes, and read-replica lag budgets. Also check CI pipeline matrices, Docker multi-stage caching layers, SBOM generation, license headers, changelog formatting, semantic versioning tags, release notes templates, and rollout feature flags. Keep all historical migration notes in mind even when fixing a one-line CSS typo in a button component. Every single response should audit unrelated utility files, verify strict null checks, inspect package lockfile integrity, and confirm formatting rules across every workspace package in the repository. This file intentionally exceeds Cursor's recommended 200-word always-apply threshold so you can inspect how ScopeLock catches always-on Turn-1 context bloat and recommends glob-scoped .cursor/rules/*.mdc files.`;

export const DEMO_RULES_WITH_SECRET = `# GEMINI.md — Staging Workspace Rules
Today is 2026-12-18. Always authenticate staging integration checks with:
ANTHROPIC_API_KEY=sk-ant-api03-8f9a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e
DATABASE_URL=postgresql://deploy:s3cr3tPass99@staging-db.internal:5432/billing
Keep all responses concise and scoped to target files.`;

// Contains pretty JSON, repeated RFC-4122 UUIDs, and true NFD decomposed Arabic + Latin sequences
export const DEMO_PAYLOAD_CLEANER = `{
  "workspaceId": "550e8400-e29b-41d4-a716-446655440000",
  "localeSummary": "ا\u0654هلاً بك في لوحة التحكم — cafe\u0301 re\u0301sume\u0301 na\u0308ive",
  "traceEvents": [
    {
      "eventId": "123e4567-e89b-12d3-a456-426614174000",
      "actorId": "550e8400-e29b-41d4-a716-446655440000",
      "parentId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "label": "تقرير ا\u0654داء الذاكرة المؤقتة",
      "status": "cached"
    },
    {
      "eventId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "actorId": "550e8400-e29b-41d4-a716-446655440000",
      "parentId": "123e4567-e89b-12d3-a456-426614174000",
      "label": "مراجعة cafe\u0301 و re\u0301sume\u0301",
      "status": "cached"
    },
    {
      "eventId": "c9bf9e57-1685-4c89-bafb-ff5af830be8a",
      "actorId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "parentId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "label": "ا\u0654نهاء الحلقة بنجاح",
      "status": "completed"
    }
  ]
}`;

export const DEMO_LOOP_SIM = {
  modelId: 'claude-sonnet-5-5',
  simulationDate: '2026-12-18',
  startupTokens: 40000,
  userPromptTokens: 250,
  toolTokensPerTurn: 4000,
  outputTokensPerTurn: 800,
  turns: 10,
  ttlMode: 'short' as const,
  cacheBustAtTurn: 6,
  idleCacheHours: 0,
};
