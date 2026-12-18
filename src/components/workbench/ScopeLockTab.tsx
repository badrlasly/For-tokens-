import { ArrowRight, RotateCcw, Scissors } from 'lucide-react';
import { useMemo } from 'react';
import { DEMO_SCOPE_LOCK } from '../../data/demo-presets';
import { useTokenCount } from '../../hooks/useTokenCount';
import { getModelById } from '../../lib/engines/loop-simulator';
import { buildScopeLockedPrompt } from '../../lib/engines/scope-lock';
import { scanSecrets } from '../../lib/engines/secret-scanner';
import type { TargetIde, TaskType } from '../../lib/engines/types';
import { CopyButton } from '../shared/CopyButton';
import { CurlSnippetDrawer } from '../shared/CurlSnippetDrawer';
import { SecretWarningBanner } from '../shared/SecretWarningBanner';
import { TokenBadge } from '../shared/TokenBadge';

export interface ScopeLockState {
  rawPrompt: string;
  taskType: TaskType;
  targetFilesText: string;
  verifyCommand: string;
  noRefactor: boolean;
  stopBroadSearch: boolean;
  twoStrikeBreaker: boolean;
  beBriefOutput: boolean;
}

interface ScopeLockTabProps {
  state: ScopeLockState;
  onChange: (next: ScopeLockState) => void;
  targetIde: TargetIde;
  modelId: string;
  onSimulateHandoff: (assembledTokens: number) => void;
}

const TASK_TYPES: { id: TaskType; label: string }[] = [
  { id: 'bug-fix', label: 'Bug Fix' },
  { id: 'feature', label: 'Feature' },
  { id: 'single-file-edit', label: 'Single-File Edit' },
  { id: 'explain-only', label: 'Explain Only' },
];

export function ScopeLockTab({
  state,
  onChange,
  targetIde,
  modelId,
  onSimulateHandoff,
}: ScopeLockTabProps) {
  const model = useMemo(() => getModelById(modelId), [modelId]);

  const targetFiles = useMemo(
    () =>
      state.targetFilesText
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [state.targetFilesText]
  );

  const result = useMemo(
    () =>
      buildScopeLockedPrompt({
        rawPrompt: state.rawPrompt,
        targetIde,
        taskType: state.taskType,
        targetFiles,
        verifyCommand: state.verifyCommand,
        options: {
          noRefactor: state.noRefactor,
          stopBroadSearch: state.stopBroadSearch,
          twoStrikeBreaker: state.twoStrikeBreaker,
          beBriefOutput: state.beBriefOutput,
        },
      }),
    [state, targetIde, targetFiles]
  );

  const secrets = useMemo(() => scanSecrets(state.rawPrompt), [state.rawPrompt]);

  const rawTokens = useTokenCount(
    state.rawPrompt,
    model.tokenizerFamily,
    'scope-raw'
  );
  const assembledTokens = useTokenCount(
    result.assembledPrompt,
    model.tokenizerFamily,
    'scope-assembled'
  );

  const toggle = (
    key: 'noRefactor' | 'stopBroadSearch' | 'twoStrikeBreaker' | 'beBriefOutput'
  ) => {
    onChange({ ...state, [key]: !state[key] });
  };

  return (
    <div className="space-y-5">
      <SecretWarningBanner
        matches={secrets}
        contextLabel="Detected in your raw prompt before copying or sharing"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input & Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label
                htmlFor="scope-raw-prompt"
                className="text-sm font-medium text-white"
              >
                Raw task prompt
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...state,
                    rawPrompt: DEMO_SCOPE_LOCK.rawPrompt,
                    targetFilesText: DEMO_SCOPE_LOCK.targetFilesText,
                    verifyCommand: DEMO_SCOPE_LOCK.verifyCommand,
                  })
                }
                className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset demo</span>
              </button>
            </div>
            <textarea
              id="scope-raw-prompt"
              rows={5}
              value={state.rawPrompt}
              onChange={(e) => onChange({ ...state, rawPrompt: e.target.value })}
              placeholder="Paste your rough agent prompt here..."
              className="w-full obsidian-well px-3.5 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-white/30 resize-y"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <TokenBadge
                result={rawTokens.count}
                pending={rawTokens.pending}
                prefix="Raw"
              />
              <span className="text-xs text-white/45 font-mono tabular-nums">
                {result.removedFolklore.length} folklore{' '}
                {result.removedFolklore.length === 1 ? 'phrase' : 'phrases'} flagged
              </span>
            </div>
          </div>

          {/* Task Type Segmented Buttons */}
          <div>
            <span className="block text-xs text-white/55 mb-2">Task mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#121215] border border-white/[0.09] rounded-xl">
              {TASK_TYPES.map((t) => {
                const active = state.taskType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChange({ ...state, taskType: t.id })}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-black'
                        : 'text-white/65 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target files & Verify command */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="scope-target-files"
                className="block text-xs text-white/55 mb-1.5"
              >
                Allowed files (comma-separated)
              </label>
              <input
                id="scope-target-files"
                type="text"
                value={state.targetFilesText}
                onChange={(e) =>
                  onChange({ ...state, targetFilesText: e.target.value })
                }
                placeholder="src/auth/webhook.ts, tests/webhook.test.ts"
                className="w-full obsidian-well px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
              />
            </div>
            <div>
              <label
                htmlFor="scope-verify-cmd"
                className="block text-xs text-white/55 mb-1.5"
              >
                Single verification command
              </label>
              <input
                id="scope-verify-cmd"
                type="text"
                value={state.verifyCommand}
                onChange={(e) =>
                  onChange({ ...state, verifyCommand: e.target.value })
                }
                placeholder="npm test -- tests/webhook.test.ts"
                className="w-full obsidian-well px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
              />
            </div>
          </div>

          {/* Guardrail Toggles */}
          <div>
            <span className="block text-xs text-white/55 mb-2">
              Loop-control guardrails (~100–150 tokens to prevent 10-turn drift)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  key: 'noRefactor' as const,
                  label: 'No opportunistic refactors',
                  desc: 'Minimal diff only',
                },
                {
                  key: 'stopBroadSearch' as const,
                  label: 'Stop broad repo scans',
                  desc: 'Read target files & direct imports',
                },
                {
                  key: 'twoStrikeBreaker' as const,
                  label: 'Two-strike circuit breaker',
                  desc: 'Stop after 2 failed verifies',
                },
                {
                  key: 'beBriefOutput' as const,
                  label: 'End with "be brief."',
                  desc: 'Cuts 5x output token inflation',
                },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04] px-3 py-2.5 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={state[opt.key]}
                    onChange={() => toggle(opt.key)}
                    className="mt-0.5 h-4 w-4 rounded border-white/25 bg-black accent-white cursor-pointer"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-white">
                      {opt.label}
                    </span>
                    <span className="block text-[11px] text-white/45">
                      {opt.desc}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Removed Folklore Diff Annotations */}
          {result.removedFolklore.length > 0 && (
            <div className="pt-2 border-t border-white/[0.08]">
              <div className="flex items-center gap-2 text-xs text-white/75 mb-2.5">
                <Scissors className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-medium">
                  Scrubbed exploratory folklore (arXiv:2608.01347v2)
                </span>
              </div>
              <ul className="divide-y divide-white/[0.07]">
                {result.removedFolklore.map((match, idx) => (
                  <li key={`${match.id}-${idx}`} className="py-2.5 first:pt-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono text-red-300 line-through">
                        “{match.matchedText}”
                      </span>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <span className="text-white/50">{match.category}</span>
                    </div>
                    <p className="text-xs text-white/60 mt-1 leading-relaxed">
                      {match.rationale}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Assembled Primacy-to-Recency Output */}
        <div className="lg:col-span-6 space-y-4">
          <div className="obsidian-well p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-medium text-white">
                  Scope-locked prompt (Primacy → Recency)
                </h3>
                <p className="text-xs text-white/50 mt-0.5">{result.ideHeaderNote}</p>
              </div>
              <CopyButton
                text={result.assembledPrompt}
                label="Copy prompt"
                variant="primary"
              />
            </div>

            <pre className="mt-4 whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-white/90 overflow-x-auto">
              {result.assembledPrompt}
            </pre>

            <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <TokenBadge
                result={assembledTokens.count}
                pending={assembledTokens.pending}
                prefix="Output"
              />
              <span className="text-xs text-white/50 font-mono tabular-nums">
                {assembledTokens.count.tokens - rawTokens.count.tokens >= 0 ? '+' : ''}
                {(assembledTokens.count.tokens - rawTokens.count.tokens).toLocaleString()} tok
                guardrail delta
              </span>
            </div>

            <CurlSnippetDrawer
              family={model.tokenizerFamily}
              sampleText={result.assembledPrompt}
            />
          </div>

          {/* Cross-Tab Handoff CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/[0.1] bg-white/[0.02] px-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-white">
                Check the quadratic turn savings
              </p>
              <p className="text-xs text-white/55 mt-0.5">
                Trimming 150 tokens saves ~0.1%. Locking 10 turns → 4 turns saves ~55% on{' '}
                {model.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onSimulateHandoff(Math.max(100, assembledTokens.count.tokens))
              }
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-black px-4 py-2 text-xs font-medium hover:bg-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Simulate 10 turns → 4 turns in Loop Simulator</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
