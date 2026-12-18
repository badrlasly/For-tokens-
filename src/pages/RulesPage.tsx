import { ArrowLeft } from 'lucide-react';
import ideLimitsData from '../data/ide-limits.json';
import type { IdeLimitEntry, TargetIde } from '../lib/engines/types';
import { WorkbenchShell } from '../components/workbench/WorkbenchShell';

const IDES = ideLimitsData.ides as IdeLimitEntry[];

interface RulesPageProps {
  ideSlug: string;
  onNavigate: (path: string) => void;
}

const IDE_CHECKLISTS: Record<string, string[]> = {
  cursor: [
    'Keep alwaysApply: true rules strictly under 200 words so every chat turn does not pay an unnecessary prefix tax.',
    'Split framework or language guidance into glob-scoped .cursor/rules/*.mdc files (for example globs: "src/**/*.tsx").',
    'Never embed current dates or volatile session UUIDs inside rule headers—doing so busts prompt caches.',
  ],
  'google-antigravity': [
    'Keep always-loaded GEMINI.md and AGENTS.md workspace instructions comfortably below the 20,000-token ceiling.',
    'When targeting Gemini 4 Argon, maintain at least 4,096 static prefix tokens so implicit prefix caching activates.',
    'Account for Gemini 4’s 2,050-token trailing snap-back window by keeping volatile task notes at the very end.',
  ],
  'claude-code': [
    'Keep CLAUDE.md static and concise; Claude 4.7+/5.x tokenizers emit roughly 30% more tokens than legacy Claude releases.',
    'Defer rarely used MCP servers via Tool Search when mounted tools reach 10+ or schema tokens exceed 10,000.',
    'Avoid mid-session edits to CLAUDE.md or system tool lists—a single Turn-6 cache bust on Sonnet 5.5 jumps session cost from $0.3421 to $0.4848.',
  ],
  'devin-desktop': [
    'Stay strictly below Windsurf / Devin Desktop’s 12,000-character workspace ceiling and 6,000-character global ceiling.',
    'Move step-by-step release runbooks out of always-loaded rules into explicit task playbooks.',
    'Verify with the Rules & MCP Auditor below before committing .windsurfrules or .devin/rules.md changes.',
  ],
};

export function RulesPage({ ideSlug, onNavigate }: RulesPageProps) {
  const ide = IDES.find((i) => i.id === ideSlug) ?? IDES[0];
  const checklist = IDE_CHECKLISTS[ide.id] ?? IDE_CHECKLISTS.cursor;

  return (
    <div className="py-12 space-y-12">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 space-y-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to ScopeLock overview</span>
        </a>

        <div className="max-w-3xl space-y-3">
          <p className="text-xs text-white/50">
            IDE Rules Reference · {ide.rulesFiles.join(' / ')}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white">
            {ide.name} Rules &amp; Turn-1 Tax Guide
          </h1>
          <p className="text-base text-white/65 leading-relaxed">{ide.summary}</p>
        </div>

        {/* Key Limits Grid */}
        <div className="obsidian-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-medium text-white">Hard &amp; Recommended Caps</h2>
            <dl className="divide-y divide-white/[0.08] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-white/55">Rule files</dt>
                <dd className="font-mono text-xs text-white text-right">
                  {ide.rulesFiles.join(', ')}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-white/55">Max token ceiling</dt>
                <dd className="font-mono tabular-nums text-white">
                  {ide.maxTokens ? `${ide.maxTokens.toLocaleString()} tok` : 'Context-dependent'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-white/55">Workspace / Global char cap</dt>
                <dd className="font-mono tabular-nums text-white">
                  {ide.maxCharsWorkspace
                    ? `${ide.maxCharsWorkspace.toLocaleString()} / ${
                        ide.maxCharsGlobal ? ide.maxCharsGlobal.toLocaleString() : '—'
                      }`
                    : 'No hard char cap'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-white/55">Always-apply target</dt>
                <dd className="font-mono tabular-nums text-white">
                  &lt; {ide.recommendedAlwaysApplyWords} words
                </dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-medium text-white">
              Cache-Safe Checklist for {ide.name}
            </h2>
            <ul className="divide-y divide-white/[0.08] text-sm text-white/75">
              {checklist.map((item) => (
                <li key={item} className="py-3 first:pt-0">
                  {item}
                </li>
              ))}
              <li className="py-3 text-white/60 text-xs">{ide.mcpDeferralNote}</li>
            </ul>
          </div>
        </div>

        {/* Switcher to other IDEs */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/45 mr-1">Compare other IDEs:</span>
          {IDES.filter((i) => i.id !== 'copilot').map((item) => (
            <a
              key={item.id}
              href={`/rules/${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/rules/${item.id}`);
              }}
              className={`px-3 py-1.5 rounded-full border transition-colors ${
                item.id === ide.id
                  ? 'bg-white text-black border-white font-medium'
                  : 'border-white/[0.12] text-white/70 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {item.name}
            </a>
          ))}
        </div>
      </div>

      {/* Live Pre-Configured Rules Auditor */}
      <WorkbenchShell
        initialIde={ide.id as TargetIde}
        initialTab="rules-auditor"
      />
    </div>
  );
}
