import { ArrowUpRight } from 'lucide-react';
import { siteConfig } from '../../config/site';

export function SponsorSlot() {
  return (
    <section
      aria-label="Open source sponsorship"
      className="mx-auto max-w-[1240px] px-5 sm:px-8 pb-8"
    >
      <div className="obsidian-card px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-white/45">Open-source stewardship</p>
          <h3 className="font-display text-base sm:text-lg font-medium text-white">
            Keep ScopeLock free, ad-free, and catalog-accurate
          </h3>
          <p className="text-xs text-white/55 max-w-2xl">
            Sponsor ongoing pricing-catalog maintenance, IDE rules benchmarks, and the V2
            offline Claude Code JSONL session analyzer. Reach out at{' '}
            <a
              href={`mailto:${siteConfig.sponsorEmail}`}
              className="text-white/85 underline decoration-white/25 hover:decoration-white"
            >
              {siteConfig.sponsorEmail}
            </a>
            .
          </p>
        </div>

        <a
          href={siteConfig.sponsorUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span>Sponsor on GitHub</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
