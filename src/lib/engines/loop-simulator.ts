import pricingCatalogData from '../../data/pricing-catalog.json';
import type {
  CacheTtlMode,
  LoopCostBreakdown,
  LoopSimulationInput,
  LoopSimulationResult,
  ModelPricingEntry,
  PricingCatalog,
  PricingTier,
} from './types';

export const PRICING_CATALOG: PricingCatalog = pricingCatalogData as PricingCatalog;

export function getModelById(modelId: string): ModelPricingEntry {
  return (
    PRICING_CATALOG.models.find((m) => m.id === modelId) ??
    PRICING_CATALOG.models.find((m) => m.id === 'claude-sonnet-5-5') ??
    PRICING_CATALOG.models[0]
  );
}

export function resolveActiveTier(
  model: ModelPricingEntry,
  simulationDate: string
): { activeTier: PricingTier; nextTierChange: { effectiveFrom: string; summary: string } | null } {
  const sorted = [...model.tiers].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom)
  );
  let activeTier = sorted[0];
  let nextTierChange: { effectiveFrom: string; summary: string } | null = null;

  for (const tier of sorted) {
    if (tier.effectiveFrom <= simulationDate) {
      activeTier = tier;
    } else if (!nextTierChange) {
      const diffs: string[] = [];
      if (tier.inputPerM !== activeTier.inputPerM) {
        diffs.push(`input $${activeTier.inputPerM} -> $${tier.inputPerM}/M`);
      }
      if (tier.outputPerM !== activeTier.outputPerM) {
        diffs.push(`output $${activeTier.outputPerM} -> $${tier.outputPerM}/M`);
      }
      if (tier.cacheWriteShortPerM !== activeTier.cacheWriteShortPerM) {
        diffs.push(
          `cache write $${activeTier.cacheWriteShortPerM} -> $${tier.cacheWriteShortPerM}/M`
        );
      }
      if (tier.storagePerMPerHour !== activeTier.storagePerMPerHour) {
        diffs.push(
          `storage $${activeTier.storagePerMPerHour} -> $${tier.storagePerMPerHour}/M/hr`
        );
      }
      nextTierChange = {
        effectiveFrom: tier.effectiveFrom,
        summary: diffs.join(', ') || 'Scheduled pricing tier update',
      };
    }
  }

  return { activeTier, nextTierChange };
}

/**
 * Exact naive stateless quadratic formula:
 * TotalInput_naive = N * (S + u_0) + ((u_tool + r) * N * (N - 1)) / 2
 */
export function computeNaiveQuadraticInputTokens(
  S: number,
  u0: number,
  uTool: number,
  r: number,
  N: number
): number {
  const safeN = Math.max(1, Math.floor(N));
  const delta = uTool + r;
  return safeN * (S + u0) + (delta * safeN * (safeN - 1)) / 2;
}

export function computeBreakEvenTurns(
  inputPerM: number,
  writePerM: number,
  readPerM: number
): number {
  if (writePerM <= inputPerM) return 1;
  const writeSurcharge = writePerM - inputPerM;
  const savingsPerSubsequentTurn = inputPerM - readPerM;
  if (savingsPerSubsequentTurn <= 0) return Number.POSITIVE_INFINITY;
  // Total turns N needed so (N - 1) * savings >= writeSurcharge
  const subsequentTurns = Math.ceil(writeSurcharge / savingsPerSubsequentTurn);
  return 1 + subsequentTurns;
}

interface ScenarioRunParams {
  scenarioId: string;
  label: string;
  description: string;
  model: ModelPricingEntry;
  tier: PricingTier;
  ttlMode: CacheTtlMode;
  cachingEnabled: boolean;
  S: number;
  u0: number;
  uTool: number;
  r: number;
  N: number;
  cacheBustAtTurn?: number | null;
  idleCacheHours: number;
}

function runScenario(params: ScenarioRunParams): LoopCostBreakdown {
  const {
    scenarioId,
    label,
    description,
    model,
    tier,
    ttlMode,
    cachingEnabled,
    S,
    u0,
    uTool,
    r,
    N,
    cacheBustAtTurn,
    idleCacheHours,
  } = params;

  const safeN = Math.max(1, Math.floor(N));
  const basePrefix = Math.max(0, S) + Math.max(0, u0);
  const delta = Math.max(0, uTool) + Math.max(0, r);
  const peakContextTokens = basePrefix + delta * (safeN - 1);
  const totalInputTokens = computeNaiveQuadraticInputTokens(S, u0, uTool, r, safeN);
  const totalOutputTokens = safeN * Math.max(0, r);

  const writePerMBase =
    ttlMode === 'long' ? tier.cacheWriteLongPerM : tier.cacheWriteShortPerM;
  const writeMultiplier = tier.inputPerM > 0 ? writePerMBase / tier.inputPerM : 1;
  const readMultiplier = tier.inputPerM > 0 ? tier.cacheReadPerM / tier.inputPerM : 0;

  let totalWriteTokens = 0;
  let totalReadTokens = 0;
  let writeCost = 0;
  let readCost = 0;
  let uncachedInputCost = 0;
  let outputCost = 0;
  let cliffTriggered = false;
  let belowMinCacheFloor = false;
  let snapBackAdjusted = false;

  for (let t = 1; t <= safeN; t++) {
    const turnInput = basePrefix + delta * (t - 1);
    const overCliff = Boolean(model.cliff && turnInput > model.cliff.thresholdTokens);
    if (overCliff) cliffTriggered = true;

    const effInputPerM = overCliff && model.cliff ? model.cliff.aboveInputPerM : tier.inputPerM;
    const effOutputPerM = overCliff && model.cliff ? model.cliff.aboveOutputPerM : tier.outputPerM;
    const effWritePerM = effInputPerM * writeMultiplier;
    const effReadPerM = effInputPerM * readMultiplier;

    outputCost += (r * effOutputPerM) / 1_000_000;

    if (!cachingEnabled) {
      uncachedInputCost += (turnInput * effInputPerM) / 1_000_000;
      continue;
    }

    // Check minimum cache floor on Turn 1 / current prefix
    if (turnInput < model.minCacheTokens) {
      belowMinCacheFloor = true;
      uncachedInputCost += (turnInput * effInputPerM) / 1_000_000;
      continue;
    }

    if (t === 1) {
      totalWriteTokens += turnInput;
      writeCost += (turnInput * effWritePerM) / 1_000_000;
    } else if (cacheBustAtTurn && t === cacheBustAtTurn) {
      // Full accumulated prefix + new delta must be rewritten on bust turn
      totalWriteTokens += turnInput;
      writeCost += (turnInput * effWritePerM) / 1_000_000;
    } else {
      let priorPrefix = basePrefix + delta * (t - 2);
      let incrementalWrite = delta;

      // Gemini 4 Argon 2,050-token trailing snap-back rule (only when priorPrefix exceeds snap-back window)
      if (
        model.trailingSnapBackTokens &&
        model.trailingSnapBackTokens > 0 &&
        priorPrefix > model.minCacheTokens + model.trailingSnapBackTokens
      ) {
        const snap = Math.min(model.trailingSnapBackTokens, priorPrefix - model.minCacheTokens);
        priorPrefix -= snap;
        incrementalWrite += snap;
        snapBackAdjusted = true;
      }

      totalReadTokens += priorPrefix;
      totalWriteTokens += incrementalWrite;
      readCost += (priorPrefix * effReadPerM) / 1_000_000;
      writeCost += (incrementalWrite * effWritePerM) / 1_000_000;
    }
  }

  // Explicit cache storage cost (Gemini 3.x models)
  const storageCost =
    cachingEnabled && !belowMinCacheFloor && tier.storagePerMPerHour > 0 && idleCacheHours > 0
      ? (peakContextTokens / 1_000_000) * tier.storagePerMPerHour * idleCacheHours
      : 0;

  const totalCost = writeCost + readCost + uncachedInputCost + outputCost + storageCost;

  return {
    scenarioId,
    label,
    description,
    turns: safeN,
    startupTokens: S,
    userPromptTokens: u0,
    peakContextTokens,
    totalInputTokens,
    totalWriteTokens,
    totalReadTokens,
    totalOutputTokens,
    writeCost,
    readCost,
    uncachedInputCost,
    outputCost,
    storageCost,
    totalCost,
    deltaVsBaselinePct: 0,
    cliffTriggered,
    belowMinCacheFloor,
    snapBackAdjusted,
  };
}

export function simulateLoopCosts(input: LoopSimulationInput): LoopSimulationResult {
  const model = getModelById(input.modelId);
  const { activeTier, nextTierChange } = resolveActiveTier(model, input.simulationDate);

  const S = Math.max(0, input.startupTokens);
  const u0 = Math.max(1, input.userPromptTokens);
  const uTool = Math.max(0, input.toolTokensPerTurn);
  const r = Math.max(1, input.outputTokensPerTurn);
  const N = Math.max(1, Math.floor(input.turns));
  const bustTurn =
    input.cacheBustAtTurn && input.cacheBustAtTurn >= 2 && input.cacheBustAtTurn <= N
      ? input.cacheBustAtTurn
      : Math.min(N, Math.max(2, Math.ceil(N * 0.6)));
  const idleHours = Math.max(0, input.idleCacheHours ?? 0);

  const baseline = runScenario({
    scenarioId: 'baseline-cached',
    label: 'Baseline Cached',
    description: `${N} turns with prefix caching enabled`,
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: true,
    S,
    u0,
    uTool,
    r,
    N,
    idleCacheHours: idleHours,
  });

  const noCache = runScenario({
    scenarioId: 'no-cache',
    label: 'No Caching',
    description: 'Stateless quadratic re-billing on every turn',
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: false,
    S,
    u0,
    uTool,
    r,
    N,
    idleCacheHours: 0,
  });

  const trimUserDelta = Math.min(150, Math.max(0, u0 - 50));
  const trimUserOnly = runScenario({
    scenarioId: 'trim-user-only',
    label: `Trim User Prompt (-${trimUserDelta})`,
    description: 'Shortening the prompt without reducing turns',
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: true,
    S,
    u0: Math.max(1, u0 - trimUserDelta),
    uTool,
    r,
    N,
    idleCacheHours: idleHours,
  });

  const mcpDeferDelta = Math.min(20000, S);
  const deferMcp = runScenario({
    scenarioId: 'defer-mcp',
    label: `Defer MCP (-${Math.round(mcpDeferDelta / 1000)}K)`,
    description: 'Tool Search / deferred loading trims Turn-1 prefix',
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: true,
    S: Math.max(0, S - mcpDeferDelta),
    u0,
    uTool,
    r,
    N,
    idleCacheHours: idleHours,
  });

  // Scope-Locked: +150 prompt tokens of guardrails -> ~60% fewer turns (10 -> 4), tighter tool & output footprint
  const scopedN = N === 10 ? 4 : Math.max(2, Math.round(N * 0.4));
  const scopedU0 = u0 + 150;
  const scopedUTool = uTool === 4000 ? 1500 : Math.round(uTool * 0.375);
  const scopedR = r === 800 ? 600 : Math.round(r * 0.75);
  const scopeLocked = runScenario({
    scenarioId: 'scope-locked',
    label: `Scope-Locked (${N} -> ${scopedN} turns)`,
    description: '+150 guardrail tokens cut exploration turns and tool output',
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: true,
    S,
    u0: scopedU0,
    uTool: scopedUTool,
    r: scopedR,
    N: scopedN,
    idleCacheHours: idleHours,
  });

  const cacheBust = runScenario({
    scenarioId: 'cache-bust',
    label: `Turn-${bustTurn} Cache Bust`,
    description: 'Single mid-session prefix mutation forces full cache rewrite',
    model,
    tier: activeTier,
    ttlMode: input.ttlMode,
    cachingEnabled: true,
    S,
    u0,
    uTool,
    r,
    N,
    cacheBustAtTurn: bustTurn,
    idleCacheHours: idleHours,
  });

  const rawScenarios = [
    baseline,
    noCache,
    trimUserOnly,
    deferMcp,
    scopeLocked,
    cacheBust,
  ];

  const scenarios = rawScenarios.map((sc) => ({
    ...sc,
    deltaVsBaselinePct:
      baseline.totalCost > 0
        ? ((sc.totalCost - baseline.totalCost) / baseline.totalCost) * 100
        : 0,
  }));

  const breakEvenTurnsShort = computeBreakEvenTurns(
    activeTier.inputPerM,
    activeTier.cacheWriteShortPerM,
    activeTier.cacheReadPerM
  );
  const breakEvenTurnsLong = computeBreakEvenTurns(
    activeTier.inputPerM,
    activeTier.cacheWriteLongPerM,
    activeTier.cacheReadPerM
  );

  const writePerMSelected =
    input.ttlMode === 'long'
      ? activeTier.cacheWriteLongPerM
      : activeTier.cacheWriteShortPerM;
  const turn1LosesOnWritePremium = writePerMSelected > activeTier.inputPerM;

  const explicitStorageWarning =
    model.explicitStorageWarning && activeTier.storagePerMPerHour > 0
      ? `Explicit cache storage bills $${activeTier.storagePerMPerHour.toFixed(2)}/M tokens/hour even while idle. Set short TTLs or delete caches between sessions.`
      : null;

  const cliffWarning =
    baseline.cliffTriggered && model.cliff
      ? `${model.name} crosses its ${model.cliff.thresholdTokens.toLocaleString()}-token pricing cliff (${model.cliff.multiplierLabel}) at ${baseline.peakContextTokens.toLocaleString()} peak tokens.`
      : model.cliff && baseline.peakContextTokens >= model.cliff.thresholdTokens * 0.8
        ? `Peak context (${baseline.peakContextTokens.toLocaleString()} tok) is within 20% of ${model.name}'s ${model.cliff.thresholdTokens.toLocaleString()}-token cliff.`
        : null;

  const minFloorWarning = baseline.belowMinCacheFloor
    ? `Startup + prompt prefix (${(S + u0).toLocaleString()} tok) is below ${model.name}'s ${model.minCacheTokens.toLocaleString()}-token cache floor—caching is inactive.`
    : null;

  return {
    model,
    activeTier,
    nextTierChange,
    scenarios,
    breakEvenTurnsShort,
    breakEvenTurnsLong,
    turn1LosesOnWritePremium,
    explicitStorageWarning,
    cliffWarning,
    minFloorWarning,
  };
}
