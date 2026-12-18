export function ArchitectureSection() {
  return (
    <section
      aria-label="Architecture and comparison"
      className="mx-auto max-w-[1240px] px-5 sm:px-8 py-16 space-y-16"
    >
      {/* Two-Column FluidVoice-Style Comparison Cards */}
      <div>
        <div className="max-w-2xl mb-10">
          <p className="text-xs text-white/50 mb-2">Why ScopeLock exists</p>
          <h2 className="font-display text-2xl sm:text-4xl font-medium tracking-[-0.02em] text-white">
            Control turns and cache prefixes, not adjectives.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Contrast Card 1 */}
          <article className="obsidian-card p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-2xl font-medium text-white/85">
                Naive prompt shorteners
              </h3>
              <p className="text-sm text-white/50 mt-2">
                Strip words from Turn 1 while ignoring quadratic tool growth and KV-cache
                invalidation.
              </p>
              <ul className="mt-7 divide-y divide-white/[0.08] text-sm text-white/65">
                <li className="py-3.5">
                  Trimming 150 input tokens saves ~$0.0005 (~0.1%) in a 10-turn cached loop
                </li>
                <li className="py-3.5">
                  Vague compressed prompts trigger extra search turns that multiply input
                  quadratically
                </li>
                <li className="py-3.5">
                  Lossy code/HTML compression breaks line numbers and causes repair loops
                </li>
                <li className="py-3.5">
                  Often proxy private codebases and MCP configs through third-party APIs
                </li>
              </ul>
            </div>
          </article>

          {/* Contrast Card 2 */}
          <article className="obsidian-card p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-sky-400/[0.07] blur-[70px]"
            />
            <div className="relative">
              <h3 className="font-display text-2xl font-medium text-white">
                ScopeLock workbench
              </h3>
              <p className="text-sm text-white/60 mt-2">
                Deterministic, browser-local guardrails engineered around real late-2026
                tokenization and cache billing.
              </p>
              <ul className="mt-7 divide-y divide-white/[0.08] text-sm text-white/85">
                <li className="py-3.5">
                  Adds ~100–150 surgical scope &amp; two-strike tokens to collapse 10-turn
                  drift into 4 turns (~55% savings)
                </li>
                <li className="py-3.5">
                  Catches Turn-1 MCP bloat (&ge;10 tools) and cache-busting timestamps before
                  session start
                </li>
                <li className="py-3.5">
                  Lossless JSON minification, reversible UUID aliasing, and Unicode NFD → NFC
                  normalization
                </li>
                <li className="py-3.5">
                  Zero server, zero database, off-thread js-tiktoken Worker, and hash-only{' '}
                  <code className="text-xs text-white/75">#s=</code> sharing
                </li>
              </ul>
            </div>
          </article>
        </div>
      </div>

      {/* Clean Responsive Architecture Visual (HTML + inline SVG, no cluttered ASCII) */}
      <div className="obsidian-card p-6 sm:p-9">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <p className="text-xs text-white/50 mb-1.5">System boundary</p>
            <h2 className="font-display text-xl sm:text-2xl font-medium text-white">
              Zero-server client architecture
            </h2>
          </div>
          <p className="text-xs text-white/55 max-w-md">
            All four engines in <code className="text-white/80">src/lib/engines/</code> have
            zero React or DOM imports so the same package can power a CLI or VS Code
            extension.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              step: '01. Pure Core Engines',
              path: 'src/lib/engines/*.ts',
              desc: 'Scope-lock assembler, IDE/MCP tax auditor, lossless JSON/UUID/NFC cleaner, quadratic loop math, and secret regex scanner.',
            },
            {
              step: '02. Off-Thread Worker',
              path: 'src/workers/tokenizer.worker.ts',
              desc: 'js-tiktoken BPE counting with requestId cancellation so 120K-token MCP pastes never block typing.',
            },
            {
              step: '03. Hash-Only State',
              path: 'src/lib/share-state.ts',
              desc: 'LZ-string compression inside URL #s= fragments validated with Zod. Browsers never send hash fragments to servers.',
            },
            {
              step: '04. Zero-API Boundary',
              path: 'Browser Memory Only',
              desc: 'No backend routes, no database, no LLM calls. Optional 1-click curl snippets let you verify Anthropic/Google counts locally.',
            },
          ].map((node, index) => (
            <div key={node.step} className="relative obsidian-well p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-white">{node.step}</span>
                {index < 3 && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="hidden md:block h-3.5 w-3.5 text-white/30"
                    fill="none"
                  >
                    <path
                      d="M3 8h10m-3.5-3.5L13 8l-3.5 3.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
              <code className="text-[11px] text-sky-300/90">{node.path}</code>
              <p className="text-xs text-white/55 leading-relaxed">{node.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
