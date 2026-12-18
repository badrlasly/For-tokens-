import { ArrowLeft } from 'lucide-react';
import { WorkbenchShell } from '../components/workbench/WorkbenchShell';
import {
  getModelById,
  PRICING_CATALOG,
  resolveActiveTier,
} from '../lib/engines/loop-simulator';

interface CostPageProps {
  modelSlug: string;
  onNavigate: (path: string) => void;
}

const FEATURED_SLUGS = [
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'gpt-6-1-terra',
  'gemini-4-argon',
  'gemini-3-8-flash',
];

export function CostPage({ modelSlug, onNavigate }: CostPageProps) {
  const model = getModelById(modelSlug);
  const { activeTier, nextTierChange } = resolveActiveTier(model, '2026-12-18');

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
            {model.provider} · KV-Cache &amp; Loop Cost Economics
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white">
            {model.name} Loop Cost &amp; Cache Cliffs
          </h1>
          <p className="text-base text-white/65 leading-relaxed">{model.notes}</p>
        </div>

        {/* Tier Breakdown Card */}
        <div className="obsidian-card p-6 sm:p-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <span className="block text-xs text-white/45">Base Input / Output</span>
            <span className="font-mono tabular-nums text-xl font-medium text-white">
              ${activeTier.inputPerM.toFixed(2)} / ${activeTier.outputPerM.toFixed(2)}
            </span>
            <span className="block text-[11px] text-white/45 mt-0.5">per 1M tokens</span>
          </div>
          <div>
            <span className="block text-xs text-white/45">Cache Read</span>
            <span className="font-mono tabular-nums text-xl font-medium text-emerald-400">
              ${activeTier.cacheReadPerM.toFixed(3)}/M
            </span>
            <span className="block text-[11px] text-white/45 mt-0.5">
              {model.cacheReadMultiplier}x input multiplier
            </span>
          </div>
          <div>
            <span className="block text-xs text-white/45">Cache Write (Short / Long)</span>
            <span className="font-mono tabular-nums text-xl font-medium text-white">
              ${activeTier.cacheWriteShortPerM.toFixed(3)} / $
              {activeTier.cacheWriteLongPerM.toFixed(3)}
            </span>
            <span className="block text-[11px] text-white/45 mt-0.5">
              Min floor {model.minCacheTokens.toLocaleString()} tok
            </span>
          </div>
          <div>
            <span className="block text-xs text-white/45">Cliff / Scheduled Change</span>
            <span className="font-mono tabular-nums text-sm font-medium text-amber-300">
              {model.cliff
                ? `${model.cliff.multiplierLabel}`
                : nextTierChange
                  ? `Switch ${nextTierChange.effectiveFrom}`
                  : 'Flat tier'}
            </span>
            <span className="block text-[11px] text-white/45 mt-0.5">
              {model.cliff
                ? `Above ${model.cliff.thresholdTokens.toLocaleString()} tok`
                : nextTierChange
                  ? nextTierChange.summary
                  : 'No context cliff'}
            </span>
          </div>
        </div>

        {/* Model Switcher */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/45 mr-1">Inspect other models:</span>
          {PRICING_CATALOG.models
            .filter((m) => FEATURED_SLUGS.includes(m.slug))
            .map((m) => (
              <a
                key={m.slug}
                href={`/cost/${m.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/cost/${m.slug}`);
                }}
                className={`px-3 py-1.5 rounded-full border transition-colors ${
                  m.slug === model.slug
                    ? 'bg-white text-black border-white font-medium'
                    : 'border-white/[0.12] text-white/70 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {m.name}
              </a>
            ))}
        </div>
      </div>

      {/* Live Pre-Loaded Loop Simulator for this Model */}
      <WorkbenchShell initialModelId={model.id} initialTab="loop-simulator" />
    </div>
  );
}
