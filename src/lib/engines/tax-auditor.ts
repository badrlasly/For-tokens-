import ideLimitsData from '../../data/ide-limits.json';
import { estimateApproxTokens } from './scope-lock';
import { scanSecrets } from './secret-scanner';
import type {
  AuditFinding,
  IdeLimitEntry,
  McpAuditStats,
  TaxAuditInput,
  TaxAuditResult,
} from './types';

const IDE_LIMITS: IdeLimitEntry[] = ideLimitsData.ides as IdeLimitEntry[];

export function getIdeLimit(ideId: string): IdeLimitEntry | undefined {
  return IDE_LIMITS.find((ide) => ide.id === ideId);
}

function inspectMcpContent(content: string): {
  stats: McpAuditStats;
  unsortedKeys: boolean;
} {
  const trimmed = content.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    // Check if markdown embeds an MCP json fence
    const fenceMatch = trimmed.match(/```json\s*([\s\S]*?)```/i);
    if (!fenceMatch) {
      return {
        stats: { detected: false, serverCount: 0, toolCount: 0, estimatedSchemaTokens: 0 },
        unsortedKeys: false,
      };
    }
    return inspectMcpJsonString(fenceMatch[1]);
  }
  return inspectMcpJsonString(trimmed);
}

function inspectMcpJsonString(raw: string): {
  stats: McpAuditStats;
  unsortedKeys: boolean;
} {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    let serverCount = 0;
    let toolCount = 0;
    let detected = false;
    let unsortedKeys = false;

    const checkKeyOrder = (obj: Record<string, unknown>) => {
      const keys = Object.keys(obj);
      if (keys.length > 2) {
        const sorted = [...keys].sort();
        if (keys.some((k, i) => k !== sorted[i])) {
          unsortedKeys = true;
        }
      }
    };

    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      checkKeyOrder(parsed);
      const serversObj = (parsed.mcpServers ?? parsed.servers) as
        | Record<string, unknown>
        | undefined;
      if (serversObj && typeof serversObj === 'object') {
        detected = true;
        checkKeyOrder(serversObj);
        serverCount = Object.keys(serversObj).length;
        for (const serverVal of Object.values(serversObj)) {
          if (serverVal && typeof serverVal === 'object') {
            const tools = (serverVal as Record<string, unknown>).tools;
            if (Array.isArray(tools)) {
              toolCount += tools.length;
            } else {
              // Estimate typical 6 tools per configured server if schema array not expanded
              toolCount += 6;
            }
          }
        }
      }
      if (Array.isArray(parsed.tools)) {
        detected = true;
        toolCount = Math.max(toolCount, parsed.tools.length);
      }
    } else if (Array.isArray(parsed)) {
      const looksLikeTools = parsed.some(
        (item) =>
          item &&
          typeof item === 'object' &&
          ('inputSchema' in item || 'parameters' in item || 'function' in item)
      );
      if (looksLikeTools) {
        detected = true;
        toolCount = parsed.length;
      }
    }

    const estimatedSchemaTokens = detected ? estimateApproxTokens(raw) : 0;
    return {
      stats: { detected, serverCount, toolCount, estimatedSchemaTokens },
      unsortedKeys,
    };
  } catch {
    return {
      stats: { detected: false, serverCount: 0, toolCount: 0, estimatedSchemaTokens: 0 },
      unsortedKeys: false,
    };
  }
}

export function auditRulesAndMcp(input: TaxAuditInput): TaxAuditResult {
  const { content, targetIde, ruleScope, alwaysApply, targetModelId, exactTokenCount } = input;
  const charCount = content.length;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const estimatedTokens =
    typeof exactTokenCount === 'number' && exactTokenCount >= 0
      ? exactTokenCount
      : estimateApproxTokens(content);
  const tokenSource: 'exact' | 'estimated' =
    typeof exactTokenCount === 'number' ? 'exact' : 'estimated';

  const findings: AuditFinding[] = [];
  const { stats: mcp, unsortedKeys } = inspectMcpContent(content);

  // 1. IDE Limit checks
  if (targetIde === 'google-antigravity') {
    if (estimatedTokens > 20000) {
      findings.push({
        id: 'antigravity-over-20k',
        category: 'ide-limit',
        severity: 'critical',
        title: `Exceeds Google Antigravity 20,000-token ceiling (${estimatedTokens.toLocaleString()} tok)`,
        detail:
          'Always-loaded GEMINI.md / AGENTS.md rules above 20,000 tokens risk silent truncation and balloon Turn-1 cache writes.',
        recommendation:
          'Split domain guides into on-demand docs and keep core rules under 15,000 tokens.',
      });
    } else if (estimatedTokens >= 15000) {
      findings.push({
        id: 'antigravity-near-20k',
        category: 'ide-limit',
        severity: 'warning',
        title: `Approaching Google Antigravity 20,000-token limit (${estimatedTokens.toLocaleString()} tok)`,
        detail: 'You are above 75% of the 20,000-token workspace rules threshold.',
        recommendation: 'Move large code examples out of GEMINI.md into linked reference files.',
      });
    }
  }

  if (targetIde === 'cursor' && alwaysApply && wordCount > 200) {
    findings.push({
      id: 'cursor-always-apply-200w',
      category: 'ide-limit',
      severity: wordCount > 500 ? 'critical' : 'warning',
      title: `Cursor always-apply rule is ${wordCount.toLocaleString()} words (recommended <200)`,
      detail:
        'Large alwaysApply: true .mdc files get prepended to every single chat and agent turn regardless of file type.',
      recommendation:
        'Convert stack-specific instructions to glob-scoped .cursor/rules/*.mdc files (e.g., globs: "src/**/*.tsx").',
    });
  }

  if (targetIde === 'devin-desktop') {
    const limit = ruleScope === 'global' ? 6000 : 12000;
    const label = ruleScope === 'global' ? 'global (6,000 chars)' : 'workspace (12,000 chars)';
    if (charCount > limit) {
      findings.push({
        id: 'devin-char-overrun',
        category: 'ide-limit',
        severity: 'critical',
        title: `Exceeds Windsurf / Devin Desktop ${label} limit (${charCount.toLocaleString()} chars)`,
        detail: `Rules past ${limit.toLocaleString()} characters are truncated before model inference.`,
        recommendation:
          'Trim verbose prose or split specialized workflows into task-triggered playbooks.',
      });
    } else if (charCount > limit * 0.8) {
      findings.push({
        id: 'devin-char-near',
        category: 'ide-limit',
        severity: 'warning',
        title: `Approaching Windsurf / Devin Desktop ${label} limit (${charCount.toLocaleString()} chars)`,
        detail: 'Little headroom remains for future rule additions.',
        recommendation: 'Tighten wording to stay safely below 80% of the character ceiling.',
      });
    }
  }

  // 2. MCP Bloat check
  if (mcp.detected && (mcp.toolCount >= 10 || mcp.estimatedSchemaTokens > 10000)) {
    findings.push({
      id: 'mcp-schema-bloat',
      category: 'mcp-bloat',
      severity: mcp.toolCount >= 20 || mcp.estimatedSchemaTokens > 15000 ? 'critical' : 'warning',
      title: `High MCP Turn-1 schema tax (${mcp.toolCount} tools, ~${mcp.estimatedSchemaTokens.toLocaleString()} tok)`,
      detail:
        'Mounting >=10 MCP tools or >10,000 schema tokens forces every Turn-1 write (and every cache bust) to pay for unused tool definitions.',
      recommendation:
        'Enable MCP Tool Search / deferred loading, or migrate rarely used MCP servers (Jira, Linear, Slack) to on-demand CLI scripts.',
    });
  }

  // 3. Gemini 4 caching floor warning (4,096 tokens)
  const targetingGemini4 =
    targetModelId === 'gemini-4-argon' || targetIde === 'google-antigravity';
  if (targetingGemini4 && estimatedTokens > 0 && estimatedTokens < 4096) {
    findings.push({
      id: 'gemini4-cache-floor',
      category: 'gemini-floor',
      severity: 'info',
      title: `Prefix is below Gemini 4 Argon's 4,096-token caching floor (${estimatedTokens.toLocaleString()} tok)`,
      detail:
        'Aggressive MCP deferral or ultra-short prefixes below 4,096 tokens will not activate Gemini 4 Argon prefix caching (plus watch the 2,050-token trailing snap-back rule).',
      recommendation:
        'Keep stable core architecture/schema context above 4,096 tokens when running multi-turn loops on Gemini 4 Argon.',
    });
  }

  // 4. Cache-stability linter
  const lines = content.split(/\r?\n/);
  let cacheBusters = 0;

  const timestampRegex =
    /\b(?:new\s+Date\s*\(|Date\.now\s*\(|today\s+is\b|current[_\s-](?:date|time|timestamp)|20\d{2}-\d{2}-\d{2}T\d{2}:\d{2})/i;
  const uuidRegex =
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i;

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    if (timestampRegex.test(lineText)) {
      cacheBusters++;
      findings.push({
        id: `cache-timestamp-${lineNum}`,
        category: 'cache-stability',
        severity: 'critical',
        title: `Dynamic timestamp in static prefix (line ${lineNum})`,
        detail:
          'Injecting current dates, ISO timestamps, or new Date() inside system/rules prefixes invalidates the KV cache on every session or minute tick.',
        recommendation:
          'Move dynamic date/time values to the final user turn (or omit them entirely from rules files).',
        line: lineNum,
      });
    }
    if (uuidRegex.test(lineText)) {
      cacheBusters++;
      findings.push({
        id: `cache-uuid-${lineNum}`,
        category: 'cache-stability',
        severity: 'warning',
        title: `Raw UUID inside static prefix (line ${lineNum})`,
        detail:
          'Per-session or volatile UUIDs inside rules or tool schemas break prefix byte-equality and burn ~18 tokens each.',
        recommendation:
          'Replace dynamic IDs with stable placeholders or move volatile IDs into Turn-1 user payload.',
        line: lineNum,
      });
    }
  });

  if (unsortedKeys) {
    cacheBusters++;
    findings.push({
      id: 'cache-unsorted-json-keys',
      category: 'cache-stability',
      severity: 'warning',
      title: 'Unsorted JSON keys in MCP / config object',
      detail:
        'Non-deterministic key serialization order across builds can silently bust prompt caches between runs.',
      recommendation: 'Sort top-level server and tool keys lexicographically before serialization.',
    });
  }

  // 5. Secret pre-check
  const secrets = scanSecrets(content);
  for (const secret of secrets) {
    findings.push({
      id: `secret-${secret.type}-${secret.line}`,
      category: 'secret',
      severity: secret.type === 'email' ? 'warning' : 'critical',
      title: `Possible ${secret.label} detected (line ${secret.line}: ${secret.preview})`,
      detail:
        'Avoid copying secrets into prompts or encoding them inside shareable #s= URL fragments.',
      recommendation: 'Replace with an environment variable name (e.g. $API_KEY) before sharing.',
      line: secret.line,
    });
  }

  const cacheStabilityScore: TaxAuditResult['cacheStabilityScore'] =
    cacheBusters === 0 ? 'stable' : cacheBusters === 1 ? 'fragile' : 'busted';

  return {
    wordCount,
    charCount,
    estimatedTokens,
    tokenSource,
    mcp,
    findings,
    secretsCount: secrets.length,
    cacheStabilityScore,
  };
}
