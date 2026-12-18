import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { siteConfig } from '../../config/site';

interface FaqAndRoutesProps {
  onNavigate: (path: string) => void;
}

const FAQS = [
  {
    q: 'Does ScopeLock ever send my prompts, AGENTS.md, or MCP configs to a backend?',
    a: 'Never. All four engines and the js-tiktoken Web Worker run strictly in browser memory. Shareable links serialize state into the URL hash fragment (#s=...), which browsers do not transmit in HTTP requests.',
  },
  {
    q: 'Why does ScopeLock add ~100–150 tokens instead of shortening my prompt?',
    a: 'In cached multi-turn coding sessions, trimming 150 tokens from Turn 1 saves roughly 0.1% ($0.3421 to $0.3416 on Claude Sonnet 5.5). Replacing exploratory folklore with explicit file bounds, constraints, and a two-strike circuit breaker trims session turns from 10 to 4 (~55% modeled savings).',
  },
  {
    q: 'How accurate are the token counts for Anthropic and Google models?',
    a: 'OpenAI encodings (cl100k_base, o200k_base, o200k_harmony) are counted locally and labeled Exact (js-tiktoken). Anthropic and Google do not publish offline tokenizers, so ScopeLock shows calibrated Estimated ranges (accounting for Claude 4.7+/5.x emitting ~30% more tokens than older Claude releases) alongside 1-click curl commands for official count_tokens / countTokens APIs.',
  },
  {
    q: 'Why does the pricing simulator include Jan 1 and Jan 12, 2027 switches?',
    a: 'Pricing catalogs shift on scheduled effective dates: Gemini 3.8 Flash doubles on 2027-01-01 ($0.75 → $1.50/M in, $0.50 → $1.00/M/hr storage), and Gemini 4 Argon transitions from 0% cache write surcharge to 1.25x on 2027-01-12.',
  },
  {
    q: 'What license does ScopeLock use?',
    a: 'MIT License. All engines are clean-room TypeScript with zero BUSL-1.1 or proprietary proxy dependencies, ready to embed in CLIs or editor extensions.',
  },
];

export function FaqAndRoutes({ onNavigate }: FaqAndRoutesProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const linkProps = (path: string) => ({
    href: path,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      onNavigate(path);
    },
  });

  return (
    <div className="mx-auto max-w-[1240px] px-5 sm:px-8 space-y-20 pt-10">
      {/* Reference Route Explorer */}
      <section aria-label="Reference guides and calculators">
        <div className="max-w-2xl mb-8">
          <p className="text-xs text-white/50 mb-2">Reference pages</p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
            Deep dives by IDE, model tier, and payload tax.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="obsidian-card p-6 space-y-4">
            <h3 className="font-display text-base font-medium text-white">IDE Rule Limits</h3>
            <ul className="divide-y divide-white/[0.08] text-sm">
              {[
                { path: '/rules/cursor', label: 'Cursor (.cursor/rules/*.mdc)' },
                { path: '/rules/google-antigravity', label: 'Google Antigravity (20K ceiling)' },
                { path: '/rules/claude-code', label: 'Claude Code (CLAUDE.md + MCP)' },
                { path: '/rules/devin-desktop', label: 'Devin / Windsurf (12K / 6K chars)' },
              ].map((item) => (
                <li key={item.path}>
                  <a
                    {...linkProps(item.path)}
                    className="py-3 flex items-center justify-between text-white/70 hover:text-white transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="obsidian-card p-6 space-y-4">
            <h3 className="font-display text-base font-medium text-white">Model Cost Guides</h3>
            <ul className="divide-y divide-white/[0.08] text-sm">
              {[
                { path: '/cost/claude-sonnet-5-5', label: 'Claude Sonnet 5.5 ($2 / $10)' },
                { path: '/cost/claude-haiku-5-5', label: 'Claude Haiku 5.5 (5x >100K cliff)' },
                { path: '/cost/gpt-6-1-terra', label: 'GPT-6.1 Terra (>272K cliff)' },
                { path: '/cost/gemini-4-argon', label: 'Gemini 4 Argon (4K floor + Jan 12)' },
                { path: '/cost/gemini-3-8-flash', label: 'Gemini 3.8 Flash (Jan 1 2x switch)' },
              ].map((item) => (
                <li key={item.path}>
                  <a
                    {...linkProps(item.path)}
                    className="py-3 flex items-center justify-between text-white/70 hover:text-white transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="obsidian-card p-6 space-y-4">
            <h3 className="font-display text-base font-medium text-white">Research Guides</h3>
            <ul className="divide-y divide-white/[0.08] text-sm">
              {[
                { path: '/guides/arabic-nfd-token-tax', label: 'Arabic & Accented NFD Token Tax' },
                { path: '/guides/mcp-deferred-loading', label: 'MCP Tool Search & Deferred Loading' },
                {
                  path: '/guides/json-minification-uuid-aliasing',
                  label: 'Lossless JSON Minify & UUID Aliasing',
                },
              ].map((item) => (
                <li key={item.path}>
                  <a
                    {...linkProps(item.path)}
                    className="py-3 flex items-center justify-between text-white/70 hover:text-white transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-white/35" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Accordion FAQ */}
      <section id="faq" aria-label="Frequently asked questions" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-white">
            Frequently asked questions
          </h2>
          <p className="text-sm text-white/55 leading-relaxed">
            Honest answers on client-side privacy, tokenizer accuracy, and loop modeling.
            Anything else?{' '}
            <a
              href={siteConfig.discussionsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-white/85 underline decoration-white/25 hover:decoration-white"
            >
              Ask in GitHub Discussions
            </a>
            .
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-white/[0.09] border-t border-b border-white/[0.09]">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="text-sm sm:text-[15px] font-medium text-white group-hover:text-white/85 transition-colors">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-white/50 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="pb-5 pr-8 text-sm text-white/60 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
