import { describe, expect, it } from 'vitest';
import { scanSecrets } from '../../src/lib/engines/secret-scanner';
import { auditRulesAndMcp } from '../../src/lib/engines/tax-auditor';

describe('tax-auditor and secret-scanner', () => {
  it('flags Cursor always-apply rules exceeding 200 words', () => {
    const longRule = Array.from({ length: 240 }, (_, i) => `ruleword${i}`).join(' ');
    const res = auditRulesAndMcp({
      content: longRule,
      targetIde: 'cursor',
      ruleScope: 'workspace',
      alwaysApply: true,
    });
    expect(res.wordCount).toBe(240);
    expect(res.findings.some((f) => f.id === 'cursor-always-apply-200w')).toBe(true);
  });

  it('flags Google Antigravity 20,000-token ceiling and Gemini 4 4,096 floor', () => {
    const overrun = auditRulesAndMcp({
      content: 'Core instructions',
      targetIde: 'google-antigravity',
      ruleScope: 'workspace',
      alwaysApply: true,
      exactTokenCount: 21400,
    });
    expect(overrun.findings.some((f) => f.id === 'antigravity-over-20k')).toBe(true);

    const underFloor = auditRulesAndMcp({
      content: 'Short GEMINI.md prefix',
      targetIde: 'google-antigravity',
      ruleScope: 'workspace',
      alwaysApply: true,
      targetModelId: 'gemini-4-argon',
      exactTokenCount: 1800,
    });
    expect(underFloor.findings.some((f) => f.id === 'gemini4-cache-floor')).toBe(true);
  });

  it('flags Windsurf / Devin Desktop 12K workspace and 6K global character limits', () => {
    const resGlobal = auditRulesAndMcp({
      content: 'a'.repeat(6500),
      targetIde: 'devin-desktop',
      ruleScope: 'global',
      alwaysApply: true,
    });
    expect(resGlobal.findings.some((f) => f.id === 'devin-char-overrun')).toBe(true);
  });

  it('detects MCP >=10 tools bloat, dynamic timestamps, UUIDs, and secrets', () => {
    const mcpJson = JSON.stringify(
      {
        zetaServer: 'unsorted',
        alphaHint: 'today is 2026-12-18T10:00:00Z',
        sessionId: '550e8400-e29b-41d4-a716-446655440000',
        apiKey: 'sk-ant-api03-1234567890abcdef1234567890abcdef',
        tools: Array.from({ length: 12 }, (_, i) => ({
          name: `tool_${i}`,
          description: 'Reads remote state',
          inputSchema: { type: 'object', properties: { id: { type: 'string' } } },
        })),
      },
      null,
      2
    );

    const res = auditRulesAndMcp({
      content: mcpJson,
      targetIde: 'claude-code',
      ruleScope: 'workspace',
      alwaysApply: true,
    });

    expect(res.mcp.detected).toBe(true);
    expect(res.mcp.toolCount).toBe(12);
    expect(res.findings.some((f) => f.id === 'mcp-schema-bloat')).toBe(true);
    expect(res.findings.some((f) => f.category === 'cache-stability')).toBe(true);
    expect(res.secretsCount).toBeGreaterThanOrEqual(1);
    expect(res.cacheStabilityScore).toBe('busted');
  });

  it('detects bearer tokens, JWTs, and Postgres URIs without false positives on placeholders', () => {
    const sample = [
      'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcDEF1234567890',
      'DATABASE_URL=postgresql://admin:supersecret@db.prod.internal:5432/app',
      'SAFE_EMAIL=dev@example.com',
    ].join('\n');
    const found = scanSecrets(sample);
    expect(found.some((m) => m.type === 'jwt')).toBe(true);
    expect(found.some((m) => m.type === 'bearer-token')).toBe(true);
    expect(found.some((m) => m.type === 'db-uri')).toBe(true);
    expect(found.some((m) => m.type === 'email')).toBe(false);
  });
});
