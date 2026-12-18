import { AlertTriangle, Calendar, Clock, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { DEMO_LOOP_SIM } from '../../data/demo-presets';
import { PRICING_CATALOG, simulateLoopCosts } from '../../lib/engines/loop-simulator';
import type { CacheTtlMode } from '../../lib/engines/types';

export interface LoopSimState {
  startupTokens: number;
  userPromptTokens: number;
  toolTokensPerTurn: number;
  outputTokensPerTurn: number;
  turns: number;
  ttlMode: CacheTtlMode;
  cacheBustAtTurn: number;
  idleCacheHours: number;
}

interface LoopSimulatorTabProps {
  state: LoopSimState;
  onChange: (next: LoopSimState) => void;
  modelId: string;
  onModelChange: (modelId: string) => void;
  simulationDate: string;
  onDateChange: (date: string) => void;
}

function formatUsd(val: number): string {
  return `$${val.toFixed(4)}`;
}

const DATE_PRESETS = [
  { date: '2026-12-18', label: 'Dec 2026 (Current)' },
  { date: '2027-01-01', label: 'Jan 1, 2027 (3.8 Flash 2x)' },
  { date: '2027-01-12', label: 'Jan 12, 2027 (G4 1.25x write)' },
];

export function LoopSimulatorTab({
  state,
  onChange,
  modelId,
  onModelChange,
  simulationDate,
  onDateChange,
}: LoopSimulatorTabProps) {
  const sim = useMemo(
    () =>
      simulateLoopCosts({
        modelId,
        simulationDate,
        ttlMode: state.ttlMode,
        startupTokens: state.startupTokens,
        userPromptTokens: state.userPromptTokens,
        toolTokensPerTurn: state.toolTokensPerTurn,
        outputTokensPerTurn: state.outputTokensPerTurn,
        turns: state.turns,
        cacheBustAtTurn: state.cacheBustAtTurn,
        idleCacheHours: state.idleCacheHours,
      }),
    [state, modelId, simulationDate]
  );

  const maxCost = useMemo(
    () => Math.max(...sim.scenarios.map((s) => s.totalCost), 0.0001),
    [sim.scenarios]
  );

  const baseline = sim.scenarios[0];
  const scoped = sim.scenarios.find((s) => s.scenarioId === 'scope-locked');

  const updateNum = (key: keyof LoopSimState, raw: string, min: number, max: number) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onChange({ ...state, [key]: Math.min(max, Math.max(min, parsed)) });
  };

  return (
    <div className="space-y-6">
      {/* Top Controls: Model, Date-Aware Pricing Switch, Cache TTL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <div className="lg:col-span-4">
          <label htmlFor="sim-model-select" className="block text-xs text-white/55 mb-1.5">
            Model pricing tier (late-2026 catalog)
          </label>
          <select
            id="sim-model-select"
            value={modelId}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full obsidian-well px-3 py-2 text-sm text-white focus:outline-none focus:border-white/30 cursor-pointer"
          >
            {PRICING_CATALOG.models.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#0B0B0C] text-white">
                {m.provider} · {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-5">
          <span className="flex items-center gap-1.5 text-xs text-white/55 mb-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>Effective pricing date</span>
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#121215] border border-white/[0.09] rounded-xl">
            {DATE_PRESETS.map((preset) => {
              const active = simulationDate === preset.date;
              return (
                <button
                  key={preset.date}
                  type="button"
                  onClick={() => onDateChange(preset.date)}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-white text-black'
                      : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3">
          <span className="block text-xs text-white/55 mb-1.5">Cache write TTL</span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#121215] border border-white/[0.09] rounded-xl">
            <button
              type="button"
              onClick={() => onChange({ ...state, ttlMode: 'short' })}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                state.ttlMode === 'short'
                  ? 'bg-white text-black'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Short TTL
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, ttlMode: 'long' })}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                state.ttlMode === 'long'
                  ? 'bg-white text-black'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Long TTL
            </button>
          </div>
        </div>
      </div>

      {/* Active Rate Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/60 px-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
          <span>
            In <strong className="text-white">${sim.activeTier.inputPerM.toFixed(2)}/M</strong>
          </span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span>
            Out <strong className="text-white">${sim.activeTier.outputPerM.toFixed(2)}/M</strong>
          </span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span>
            Read{' '}
            <strong className="text-emerald-400">
              ${sim.activeTier.cacheReadPerM.toFixed(3)}/M ({sim.model.cacheReadMultiplier}x)
            </strong>
          </span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span>
            Write{' '}
            <strong className="text-white">
              $
              {(state.ttlMode === 'long'
                ? sim.activeTier.cacheWriteLongPerM
                : sim.activeTier.cacheWriteShortPerM
              ).toFixed(3)}
              /M
            </strong>
          </span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span>Min floor {sim.model.minCacheTokens.toLocaleString()} tok</span>
        </div>

        <button
          type="button"
          onClick={() => {
            onModelChange(DEMO_LOOP_SIM.modelId);
            onDateChange(DEMO_LOOP_SIM.simulationDate);
            onChange({
              startupTokens: DEMO_LOOP_SIM.startupTokens,
              userPromptTokens: DEMO_LOOP_SIM.userPromptTokens,
              toolTokensPerTurn: DEMO_LOOP_SIM.toolTokensPerTurn,
              outputTokensPerTurn: DEMO_LOOP_SIM.outputTokensPerTurn,
              turns: DEMO_LOOP_SIM.turns,
              ttlMode: DEMO_LOOP_SIM.ttlMode,
              cacheBustAtTurn: DEMO_LOOP_SIM.cacheBustAtTurn,
              idleCacheHours: DEMO_LOOP_SIM.idleCacheHours,
            });
          }}
          className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset Sonnet 5.5 benchmark</span>
        </button>
      </div>

      {/* Parameter Inputs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          {
            id: 'sim-startup',
            label: 'Startup S (tok)',
            key: 'startupTokens' as const,
            min: 0,
            max: 1000000,
            step: 1000,
          },
          {
            id: 'sim-u0',
            label: 'Prompt u0',
            key: 'userPromptTokens' as const,
            min: 10,
            max: 100000,
            step: 50,
          },
          {
            id: 'sim-utool',
            label: 'Tool / turn',
            key: 'toolTokensPerTurn' as const,
            min: 0,
            max: 100000,
            step: 250,
          },
          {
            id: 'sim-r',
            label: 'Output r / turn',
            key: 'outputTokensPerTurn' as const,
            min: 50,
            max: 50000,
            step: 100,
          },
          {
            id: 'sim-turns',
            label: 'Turns N',
            key: 'turns' as const,
            min: 1,
            max: 60,
            step: 1,
          },
          {
            id: 'sim-bust',
            label: 'Bust at turn',
            key: 'cacheBustAtTurn' as const,
            min: 2,
            max: Math.max(2, state.turns),
            step: 1,
          },
          {
            id: 'sim-idle',
            label: 'Idle cache hrs',
            key: 'idleCacheHours' as const,
            min: 0,
            max: 24,
            step: 0.5,
          },
        ].map((field) => (
          <div key={field.id}>
            <label htmlFor={field.id} className="block text-[11px] text-white/50 mb-1">
              {field.label}
            </label>
            <input
              id={field.id}
              type="number"
              min={field.min}
              max={field.max}
              step={field.step}
              value={state[field.key]}
              onChange={(e) =>
                updateNum(field.key, e.target.value, field.min, field.max)
              }
              className="w-full obsidian-well px-2.5 py-1.5 text-xs font-mono tabular-nums text-white focus:outline-none focus:border-white/30"
            />
          </div>
        ))}
      </div>

      {/* Warnings: Cliff, Explicit Storage, Min Floor, Scheduled Tier Switch */}
      {(sim.cliffWarning ||
        sim.explicitStorageWarning ||
        sim.minFloorWarning ||
        sim.nextTierChange) && (
        <div className="space-y-2">
          {sim.cliffWarning && (
            <div className="rounded-xl border border-red-400/30 bg-red-500/[0.08] px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-red-100">Pricing Cliff:</strong> {sim.cliffWarning}
              </span>
            </div>
          )}
          {sim.explicitStorageWarning && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                <strong className="text-amber-100">Explicit Cache Storage:</strong>{' '}
                {sim.explicitStorageWarning}
              </span>
            </div>
          )}
          {sim.minFloorWarning && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
              <span>{sim.minFloorWarning}</span>
            </div>
          )}
          {sim.nextTierChange && (
            <div className="rounded-xl border border-sky-400/25 bg-sky-500/[0.06] px-3.5 py-2.5 text-xs text-sky-200 flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-sky-300 shrink-0 mt-0.5" />
              <span>
                Upcoming rate change on{' '}
                <strong className="font-mono text-white">
                  {sim.nextTierChange.effectiveFrom}
                </strong>
                : {sim.nextTierChange.summary}. Toggle the effective date above to preview.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Break-even & Summary Readout */}
      <div className="obsidian-well p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="block text-[11px] text-white/45">
            Cache break-even point
          </span>
          <p className="text-sm font-medium text-white mt-0.5 font-mono tabular-nums">
            Short TTL: N = {sim.breakEvenTurnsShort} · Long TTL: N ={' '}
            {sim.breakEvenTurnsLong}
          </p>
          <p className="text-[11px] text-white/50 mt-0.5">
            {sim.turn1LosesOnWritePremium
              ? 'N=1 loses money on write premiums; caching pays off from turn 2+.'
              : 'Zero write premium on this date; caching breaks even immediately.'}
          </p>
        </div>
        <div>
          <span className="block text-[11px] text-white/45">
            Baseline vs Scope-Locked
          </span>
          <p className="text-sm font-medium text-white mt-0.5 font-mono tabular-nums">
            {formatUsd(baseline.totalCost)} →{' '}
            <span className="text-emerald-400">
              {scoped ? formatUsd(scoped.totalCost) : '—'}
            </span>
          </p>
          <p className="text-[11px] text-emerald-400/85 mt-0.5 font-mono tabular-nums">
            {scoped ? `${scoped.deltaVsBaselinePct.toFixed(1)}% vs baseline cached` : ''}
          </p>
        </div>
        <div>
          <span className="block text-[11px] text-white/45">
            Peak context window (Baseline)
          </span>
          <p className="text-sm font-medium text-white mt-0.5 font-mono tabular-nums">
            {baseline.peakContextTokens.toLocaleString()} tok
          </p>
          <p className="text-[11px] text-white/50 mt-0.5">
            {sim.model.cliff
              ? `Cliff at ${sim.model.cliff.thresholdTokens.toLocaleString()} tok (${sim.model.cliff.multiplierLabel})`
              : sim.model.trailingSnapBackTokens
                ? `Applies ${sim.model.trailingSnapBackTokens.toLocaleString()}-tok trailing snap-back`
                : 'Flat tier across context window'}
          </p>
        </div>
      </div>

      {/* 6-Scenario Comparison Table */}
      <div className="obsidian-well overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-white/[0.09] text-[11px] text-white/50 font-medium">
              <th className="py-3 px-4">Scenario</th>
              <th className="py-3 px-3 text-right">Turns</th>
              <th className="py-3 px-3 text-right">Total Input</th>
              <th className="py-3 px-3 text-right">Write / Read</th>
              <th className="py-3 px-3 text-right">Session Cost</th>
              <th className="py-3 px-4 text-right">vs Baseline</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {sim.scenarios.map((sc) => {
              const isBest = sc.scenarioId === 'scope-locked';
              const isWorst =
                sc.scenarioId === 'no-cache' || sc.scenarioId === 'cache-bust';
              const barPct = Math.max(4, Math.round((sc.totalCost / maxCost) * 100));

              return (
                <tr
                  key={sc.scenarioId}
                  className={`transition-colors ${
                    isBest ? 'bg-emerald-500/[0.05]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <td className="py-3 px-4">
                    <div className="font-medium text-white flex flex-wrap items-center gap-x-2">
                      <span>{sc.label}</span>
                      {sc.cliffTriggered && (
                        <span className="text-[11px] font-mono text-red-400">
                          [cliff triggered]
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/45 mt-0.5">{sc.description}</div>
                    <div className="mt-1.5 h-1 w-full max-w-[200px] rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isBest
                            ? 'bg-emerald-400'
                            : isWorst
                              ? 'bg-red-400/80'
                              : 'bg-white/60'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-white/80">
                    {sc.turns}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-white/80">
                    {sc.totalInputTokens.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-white/55">
                    {sc.scenarioId === 'no-cache'
                      ? 'Uncached'
                      : `${sc.totalWriteTokens.toLocaleString()} / ${sc.totalReadTokens.toLocaleString()}`}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-white">
                    {formatUsd(sc.totalCost)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums font-medium ${
                      sc.scenarioId === 'baseline-cached'
                        ? 'text-white/50'
                        : sc.deltaVsBaselinePct < 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                    }`}
                  >
                    {sc.scenarioId === 'baseline-cached'
                      ? 'Baseline'
                      : `${sc.deltaVsBaselinePct > 0 ? '+' : ''}${sc.deltaVsBaselinePct.toFixed(1)}%`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-white/45 leading-relaxed">
        Formula:{' '}
        <code className="text-white/70">
          TotalInput_naive = N · (S + u₀) + ((u_tool + r) · N · (N − 1)) / 2
        </code>
        . {sim.model.notes}
      </p>
    </div>
  );
}
