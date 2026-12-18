import { ArrowLeft } from 'lucide-react';
import { WorkbenchShell, type WorkbenchTabId } from '../components/workbench/WorkbenchShell';

interface GuideDefinition {
  slug: string;
  kicker: string;
  title: string;
  summary: string;
  tab: WorkbenchTabId;
  sections: { heading: string; body: string }[];
}

const GUIDES: GuideDefinition[] = [
  {
    slug: 'arabic-nfd-token-tax',
    kicker: 'Unicode Normalization · FLORES-200 Research',
    title: 'The Arabic & Accented NFD Token Tax',
    summary:
      'Decomposed Unicode (NFD) splits base glyphs and combining marks into separate code points that BPE tokenizers rarely merge—adding +18.22% tokens on o200k_base and +7.62% on cl100k_base.',
    tab: 'payload-cleaner',
    sections: [
      {
        heading: 'Why macOS filenames, PDFs, and web scrapes leak NFD',
        body: 'APFS/HFS+ paths, OCR pipelines, and copied document snippets routinely emit Unicode Normalization Form D (NFD). Visually identical characters such as ALEF WITH HAMZA ABOVE or Latin é split into two code points, fragmenting subword BPE merges across Arabic, French, Vietnamese, and German payloads.',
      },
      {
        heading: 'Lossless fix: Canonical NFC before tokenization',
        body: 'Running String.prototype.normalize("NFC") is 100% lossless for canonical equivalence and immediately collapses split combining marks back into precomposed BPE merges. Use ScopeLock’s Payload Cleaner below to inspect code-point counts and exact o200k_base token deltas locally.',
      },
    ],
  },
  {
    slug: 'mcp-deferred-loading',
    kicker: 'Turn-1 Prefix Economics · Tool Search',
    title: 'MCP Deferred Loading & The Gemini 4 Cache Floor',
    summary:
      'Mounting 10+ MCP servers eagerly injects 10,000–40,000 schema tokens into Turn 1—re-billed on every cache miss and pushing Haiku 5.5 toward its 5x >100K cliff.',
    tab: 'rules-auditor',
    sections: [
      {
        heading: 'When to defer MCP schemas or move rare servers to CLIs',
        body: 'If your workspace mounts >=10 MCP tools or >10,000 schema tokens, switch rarely used integrations (Linear, Jira, Slack, cloud billing) to Tool Search / deferred loading or thin CLI wrappers invoked only when needed. Trimming 20,000 unused startup tokens reduces a 10-turn Sonnet 5.5 loop from $0.3421 to $0.2741 (-19.9%).',
      },
      {
        heading: 'Watch the Gemini 4 Argon 4,096-token floor',
        body: 'Do not over-strip prefixes indiscriminately when targeting Gemini 4 Argon: implicit caching requires at least 4,096 tokens and applies a 2,050-token trailing snap-back window. Keep stable architecture rules above 4,096 tokens while deferring noisy volatile tool schemas.',
      },
    ],
  },
  {
    slug: 'json-minification-uuid-aliasing',
    kicker: 'Lossless Payload Engineering',
    title: 'Lossless JSON Minification & Reversible UUID Aliasing',
    summary:
      'Pretty-printed indentation burns 44%–47% extra tokens on structured tool traces, while 500 RFC-4122 UUIDs alone consume over 9,000 high-entropy tokens.',
    tab: 'payload-cleaner',
    sections: [
      {
        heading: 'Why ScopeLock bans lossy code compression by default',
        body: 'Stripping comments, whitespace, or variable names from source code breaks line numbers, confuses patch tools, and triggers multi-turn repair loops that cost far more than the saved Turn-1 tokens. Structured JSON tool outputs, by contrast, minify with zero semantic loss.',
      },
      {
        heading: 'Reversible short-integer UUID aliasing',
        body: 'Each random 36-character UUID splits into ~18–20 BPE tokens because hex digits do not form dictionary words. Mapping unique UUIDs to $1, $2 (with a local decode map to restore originals afterward) slashes trace volume while preserving every relational foreign key intact.',
      },
    ],
  },
];

interface GuidePageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function GuidePage({ slug, onNavigate }: GuidePageProps) {
  const guide = GUIDES.find((g) => g.slug === slug) ?? GUIDES[0];

  return (
    <div className="py-12 space-y-12">
      <article className="mx-auto max-w-[1240px] px-5 sm:px-8 space-y-8">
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
          <p className="text-xs text-white/50">{guide.kicker}</p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white">
            {guide.title}
          </h1>
          <p className="text-base text-white/65 leading-relaxed">{guide.summary}</p>
        </div>

        <div className="obsidian-card p-6 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-8">
          {guide.sections.map((sec, idx) => (
            <div key={sec.heading} className="space-y-2.5">
              <h2 className="font-display text-lg font-medium text-white">
                0{idx + 1}. {sec.heading}
              </h2>
              <p className="text-sm text-white/65 leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/45 mr-1">More guides:</span>
          {GUIDES.map((g) => (
            <a
              key={g.slug}
              href={`/guides/${g.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/guides/${g.slug}`);
              }}
              className={`px-3 py-1.5 rounded-full border transition-colors ${
                g.slug === guide.slug
                  ? 'bg-white text-black border-white font-medium'
                  : 'border-white/[0.12] text-white/70 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {g.title}
            </a>
          ))}
        </div>
      </article>

      <WorkbenchShell initialTab={guide.tab} />
    </div>
  );
}
