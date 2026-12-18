import { AlertTriangle, ArrowRight, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { useMemo } from 'react';
import {
  DEMO_RULES_CURSOR_LONG,
  DEMO_RULES_MCP,
  DEMO_RULES_WITH_SECRET,
} from '../../data/demo-presets';
import { useTokenCount } from '../../hooks/useTokenCount';
import { getModelById } from '../../lib/engines/loop-simulator';
import { scanSecrets } from '../../lib/engines/secret-scanner';
import { auditRulesAndMcp, getIdeLimit } from '../../lib/engines/tax-auditor';
import type { TargetIde } from '../../lib/engines/types';
import { CurlSnippetDrawer } from '../shared/CurlSnippetDrawer';
import { SecretWarningBanner } from '../shared/SecretWarningBanner';
import { TokenBadge } from '../shared/TokenBadge';

export interface RulesAuditorState {
  content: string;
  ruleScope: 'workspace' | 'global';
  alwaysApply: boolean;
}

interface RulesAuditorTabProps {
  state: RulesAuditorState;
  onChange: (next: RulesAuditorState) => void;
  targetIde: TargetIde;
  modelId: string;
  onSendPrefixToSimulator: (tokens: number) => void;
}

export function RulesAuditorTab({
  state,
  onChange,
  targetIde,
  modelId,
  onSendPrefixToSimulator,
}: RulesAuditorTabProps) {
  const model = useMemo(() => getModelById(modelId), [modelId]);
  const ideLimit = useMemo(() => getIdeLimit(targetIde), [targetIde]);
  const tokenCount = useTokenCount(
    state.content,
    model.tokenizerFamily,
    'rules-auditor'
  );

  const audit = useMemo(
    () =>
      auditRulesAndMcp({
        content: state.content,
        targetIde,
        ruleScope: state.ruleScope,
        alwaysApply: state.alwaysApply,
        targetModelId: modelId,
        exactTokenCount: tokenCount.count.tokens,
      }),
    [state, targetIde, modelId, tokenCount.count.tokens]
  );

  const secrets = useMemo(() => scanSecrets(state.content), [state.content]);

  const stabilityColor =
    audit.cacheStabilityScore === 'stable'
      ? 'text-emerald-400'
      : audit.cacheStabilityScore === 'fragile'
        ? 'text-amber-300'
        : 'text-red-400';

  const stabilityLabel =
    audit.cacheStabilityScore === 'stable'
      ? 'Cache-stable prefix'
      : audit.cacheStabilityScore === 'fragile'
        ? 'Fragile prefix (1 hazard)'
        : 'Cache-busting prefix';

  return (
    <div className="space-y-5">
      <SecretWarningBanner
        matches={secrets}
        contextLabel="Detected inside your pasted rules or MCP config"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input editor + presets */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="rules-auditor-input"
              className="text-sm font-medium text-white"
            >
              Paste AGENTS.md, GEMINI.md, CLAUDE.md, .cursor/rules, or MCP JSON
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange({ ...state, content: DEMO_RULES_MCP, alwaysApply: true })
                }
                className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                MCP 14-tool demo
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...state,
                    content: DEMO_RULES_CURSOR_LONG,
                    alwaysApply: true,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cursor &gt;200w demo
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...state, content: DEMO_RULES_WITH_SECRET })
                }
                className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Secret check demo
              </button>
            </div>
          </div>

          <textarea
            id="rules-auditor-input"
            rows={12}
            value={state.content}
            onChange={(e) => onChange({ ...state, content: e.target.value })}
            placeholder="Paste your rules file or MCP servers JSON here..."
            className="w-full obsidian-well px-3.5 py-3 text-xs font-mono leading-relaxed text-white placeholder:text-white/30 focus:outline-none focus:border-white/30 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.alwaysApply}
                  onChange={(e) =>
                    onChange({ ...state, alwaysApply: e.target.checked })
                  }
                  className="h-4 w-4 accent-white cursor-pointer"
                />
                <span>alwaysApply: true</span>
              </label>

              <div className="inline-flex items-center gap-1 p-0.5 bg-[#121215] border border-white/[0.09] rounded-lg">
                {(['workspace', 'global'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => onChange({ ...state, ruleScope: scope })}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      state.ruleScope === scope
                        ? 'bg-white text-black font-medium'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {scope === 'workspace' ? 'Workspace rule' : 'Global rule'}
                  </button>
                ))}
              </div>
            </div>

            <TokenBadge
              result={tokenCount.count}
              pending={tokenCount.pending}
              prefix="Prefix"
            />
          </div>

          <CurlSnippetDrawer
            family={model.tokenizerFamily}
            sampleText={state.content}
          />
        </div>

        {/* Right: Diagnostic Findings */}
        <div className="lg:col-span-6 space-y-4">
          {/* Compact Quantitative Metrics Strip */}
          <div className="obsidian-well p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="block text-[11px] text-white/45">Words</span>
              <span className="font-mono tabular-nums text-lg font-medium text-white">
                {audit.wordCount.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-white/45">Characters</span>
              <span className="font-mono tabular-nums text-lg font-medium text-white">
                {audit.charCount.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-white/45">MCP Tools</span>
              <span className="font-mono tabular-nums text-lg font-medium text-white">
                {audit.mcp.detected ? audit.mcp.toolCount : '—'}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-white/45">Cache Status</span>
              <span className={`text-xs font-medium ${stabilityColor}`}>
                {stabilityLabel}
              </span>
            </div>
          </div>

          {/* Active IDE Policy Context */}
          {ideLimit && (
            <div className="text-xs text-white/60 px-1">
              <span className="text-white font-medium">{ideLimit.name}</span>
              <span aria-hidden="true" className="mx-1.5 text-white/25">
                ·
              </span>
              <span>{ideLimit.summary}</span>
            </div>
          )}

          {/* Findings List */}
          <div className="obsidian-well p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <h3 className="text-sm font-medium text-white">
                Turn-1 Tax & Cache-Stability Findings
              </h3>
              <span className="text-xs font-mono tabular-nums text-white/55">
                {audit.findings.length}{' '}
                {audit.findings.length === 1 ? 'finding' : 'findings'}
              </span>
            </div>

            {audit.findings.length === 0 ? (
              <div className="py-6 flex items-center gap-3 text-sm text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Clean prefix. No IDE limit overruns, MCP bloat, cache busters, or secrets
                  detected.
                </span>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.08]">
                {audit.findings.map((finding) => {
                  const Icon =
                    finding.category === 'secret'
                      ? ShieldAlert
                      : finding.severity === 'critical'
                        ? AlertTriangle
                        : finding.severity === 'warning'
                          ? AlertTriangle
                          : Info;
                  const tone =
                    finding.severity === 'critical'
                      ? 'text-red-400'
                      : finding.severity === 'warning'
                        ? 'text-amber-300'
                        : 'text-sky-300';

                  return (
                    <li key={finding.id} className="py-3.5 first:pt-3 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${tone}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-sm font-medium text-white">
                              {finding.title}
                            </span>
                            <span className={`text-[11px] font-mono ${tone}`}>
                              {finding.severity}
                            </span>
                          </div>
                          <p className="text-xs text-white/60 mt-1 leading-relaxed">
                            {finding.detail}
                          </p>
                          <p className="text-xs text-white/85 mt-1.5">
                            Fix: {finding.recommendation}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-white/[0.02] px-4 py-3">
            <span className="text-xs text-white/65">
              Plug this measured prefix (~{audit.estimatedTokens.toLocaleString()} tok + base
              system) into Loop Simulator.
            </span>
            <button
              type="button"
              onClick={() =>
                onSendPrefixToSimulator(Math.max(4000, audit.estimatedTokens + 16000))
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] px-3.5 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Simulate prefix cost</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
