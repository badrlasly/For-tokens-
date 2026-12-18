import { describe, expect, it } from 'vitest';
import {
  computeBreakEvenTurns,
  computeNaiveQuadraticInputTokens,
  simulateLoopCosts,
} from '../../src/lib/engines/loop-simulator';

describe('loop-simulator engine', () => {
  it('computes exact naive quadratic input growth', () => {
    // S=40000, u0=250, uTool=4000, r=800, N=10
    // 10 * 40250 + 4800 * 45 = 402500 + 216000 = 618500
    expect(computeNaiveQuadraticInputTokens(40000, 250, 4000, 800, 10)).toBe(618500);
  });

  it('matches the Claude Sonnet 5.5 6-scenario research benchmark to 4 decimal places', () => {
    const res = simulateLoopCosts({
      modelId: 'claude-sonnet-5-5',
      simulationDate: '2026-12-18',
      ttlMode: 'short',
      startupTokens: 40000,
      userPromptTokens: 250,
      toolTokensPerTurn: 4000,
      outputTokensPerTurn: 800,
      turns: 10,
      cacheBustAtTurn: 6,
      idleCacheHours: 0,
    });

    const byId = Object.fromEntries(res.scenarios.map((s) => [s.scenarioId, s]));

    expect(byId['baseline-cached'].totalCost).toBeCloseTo(0.3421, 4);
    expect(byId['no-cache'].totalCost).toBeCloseTo(1.317, 4);
    expect(byId['trim-user-only'].totalCost).toBeCloseTo(0.3416, 4);
    expect(byId['defer-mcp'].totalCost).toBeCloseTo(0.2741, 4);
    expect(byId['scope-locked'].totalCost).toBeCloseTo(0.1535, 4);
    expect(byId['cache-bust'].totalCost).toBeCloseTo(0.4848, 4);

    // Break-even check: 1.25x breaks even at N=2, 2.0x breaks even at N=3
    expect(res.turn1LosesOnWritePremium).toBe(true);
    expect(res.breakEvenTurnsShort).toBe(2);
    expect(res.breakEvenTurnsLong).toBe(3);
  });

  it('switches Gemini 3.8 Flash pricing automatically on 2027-01-01', () => {
    const dec2026 = simulateLoopCosts({
      modelId: 'gemini-3-8-flash',
      simulationDate: '2026-12-18',
      ttlMode: 'short',
      startupTokens: 20000,
      userPromptTokens: 250,
      toolTokensPerTurn: 2000,
      outputTokensPerTurn: 500,
      turns: 6,
      idleCacheHours: 2,
    });

    const jan2027 = simulateLoopCosts({
      modelId: 'gemini-3-8-flash',
      simulationDate: '2027-01-02',
      ttlMode: 'short',
      startupTokens: 20000,
      userPromptTokens: 250,
      toolTokensPerTurn: 2000,
      outputTokensPerTurn: 500,
      turns: 6,
      idleCacheHours: 2,
    });

    expect(dec2026.activeTier.inputPerM).toBe(0.75);
    expect(dec2026.nextTierChange?.effectiveFrom).toBe('2027-01-01');
    expect(jan2027.activeTier.inputPerM).toBe(1.5);
    expect(jan2027.scenarios[0].totalCost).toBeCloseTo(
      dec2026.scenarios[0].totalCost * 2,
      5
    );
    expect(dec2026.explicitStorageWarning).toContain('Explicit cache storage');
  });

  it('applies Gemini 4 Argon Jan 12, 2027 write surcharge and 4,096 floor', () => {
    const dec2026 = simulateLoopCosts({
      modelId: 'gemini-4-argon',
      simulationDate: '2026-12-18',
      ttlMode: 'short',
      startupTokens: 3000,
      userPromptTokens: 250,
      toolTokensPerTurn: 500,
      outputTokensPerTurn: 400,
      turns: 3,
    });
    expect(dec2026.minFloorWarning).toContain('4,096');
    expect(dec2026.activeTier.cacheWriteShortPerM).toBe(4.0);
    expect(dec2026.nextTierChange?.effectiveFrom).toBe('2027-01-12');

    const jan2027 = simulateLoopCosts({
      modelId: 'gemini-4-argon',
      simulationDate: '2027-01-15',
      ttlMode: 'short',
      startupTokens: 20000,
      userPromptTokens: 250,
      toolTokensPerTurn: 1000,
      outputTokensPerTurn: 400,
      turns: 6,
    });
    expect(jan2027.activeTier.cacheWriteShortPerM).toBe(5.0);
    expect(jan2027.scenarios[0].snapBackAdjusted).toBe(true);
  });

  it('triggers Haiku 5.5 5x >100K pricing cliff and GPT-6 >272K cliff', () => {
    const haiku = simulateLoopCosts({
      modelId: 'claude-haiku-5-5',
      simulationDate: '2026-12-18',
      ttlMode: 'short',
      startupTokens: 90000,
      userPromptTokens: 500,
      toolTokensPerTurn: 5000,
      outputTokensPerTurn: 800,
      turns: 6,
    });
    expect(haiku.scenarios[0].cliffTriggered).toBe(true);
    expect(haiku.cliffWarning).toContain('100,000');

    const gpt61 = simulateLoopCosts({
      modelId: 'gpt-6-1-terra',
      simulationDate: '2026-12-18',
      ttlMode: 'short',
      startupTokens: 260000,
      userPromptTokens: 500,
      toolTokensPerTurn: 6000,
      outputTokensPerTurn: 1000,
      turns: 5,
    });
    expect(gpt61.scenarios[0].cliffTriggered).toBe(true);
    expect(gpt61.cliffWarning).toContain('272,000');
  });

  it('verifies break-even turns math across cache write premiums', () => {
    expect(computeBreakEvenTurns(2.0, 2.5, 0.1)).toBe(2);
    expect(computeBreakEvenTurns(2.0, 4.0, 0.1)).toBe(3);
    expect(computeBreakEvenTurns(4.0, 4.0, 0.2)).toBe(1);
  });
});
