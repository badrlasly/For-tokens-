import { describe, expect, it } from 'vitest';
import { cleanPayloadLossless } from '../../src/lib/engines/payload-cleaner';
import { decodeShareState, encodeShareState } from '../../src/lib/share-state';

describe('payload-cleaner and share-state', () => {
  it('minifies pretty JSON losslessly and leaves invalid JSON untouched', () => {
    const pretty = JSON.stringify(
      {
        records: Array.from({ length: 8 }, (_, i) => ({
          id: i,
          status: 'active',
          nested: { region: 'eu-west-2', retries: 2 },
        })),
      },
      null,
      2
    );

    const res = cleanPayloadLossless(pretty, {
      minifyJson: true,
      aliasUuids: false,
      uuidAliasStyle: 'dollar',
      normalizeNfc: false,
    });
    expect(res.jsonValid).toBe(true);
    expect(JSON.parse(res.output)).toEqual(JSON.parse(pretty));
    expect(res.jsonSavedChars / pretty.length).toBeGreaterThan(0.3);

    const invalid = '{ "broken": true, ';
    const badRes = cleanPayloadLossless(invalid, {
      minifyJson: true,
      aliasUuids: false,
      uuidAliasStyle: 'dollar',
      normalizeNfc: false,
    });
    expect(badRes.jsonValid).toBe(false);
    expect(badRes.output).toBe(invalid);
    expect(badRes.jsonNotice).toContain('Invalid JSON');
  });

  it('aliases repeated RFC UUIDs deterministically and produces a reversible decode map', () => {
    const u1 = '550e8400-e29b-41d4-a716-446655440000';
    const u2 = '123e4567-e89b-12d3-a456-426614174000';
    const input = JSON.stringify({ parent: u1, child: u2, ref: u1 }, null, 2);

    const res = cleanPayloadLossless(input, {
      minifyJson: true,
      aliasUuids: true,
      uuidAliasStyle: 'dollar',
      normalizeNfc: true,
    });

    expect(res.uuidAliases).toHaveLength(2);
    expect(res.uuidTotalReplacements).toBe(3);
    expect(res.output).toContain('"$1"');
    expect(res.output).toContain('"$2"');
    const decodeMap = JSON.parse(res.decodeMapText) as Record<string, string>;
    expect(decodeMap['$1']).toBe(u1);
    expect(decodeMap['$2']).toBe(u2);
  });

  it('normalizes NFD decomposed Arabic and accented sequences to NFC', () => {
    // Arabic ALEF + HAMZA ABOVE (NFD) and Latin e + COMBINING ACUTE ACCENT (NFD)
    const nfdSample = 'ا\u0654هلاً بك — cafe\u0301 re\u0301sume\u0301';
    const res = cleanPayloadLossless(nfdSample, {
      minifyJson: false,
      aliasUuids: false,
      uuidAliasStyle: 'dollar',
      normalizeNfc: true,
    });

    expect(res.nfdDetected).toBe(true);
    expect(res.combiningMarksReduced).toBeGreaterThanOrEqual(3);
    expect(res.codePointsAfter).toBeLessThan(res.codePointsBefore);
    expect(res.output).toBe(nfdSample.normalize('NFC'));
  });

  it('round-trips compressed #s= share state and rejects malformed payloads', () => {
    const hash = encodeShareState({
      v: 1,
      tab: 'loop-simulator',
      ide: 'claude-code',
      modelId: 'claude-sonnet-5-5',
      simulationDate: '2026-12-18',
      loopSim: {
        startupTokens: 40000,
        userPromptTokens: 250,
        toolTokensPerTurn: 4000,
        outputTokensPerTurn: 800,
        turns: 10,
        ttlMode: 'short',
        cacheBustAtTurn: 6,
        idleCacheHours: 0,
      },
    });

    expect(hash.startsWith('#s=')).toBe(true);
    const decoded = decodeShareState(hash);
    expect(decoded?.tab).toBe('loop-simulator');
    expect(decoded?.loopSim?.startupTokens).toBe(40000);
    expect(decodeShareState('#s=invalid_garbage_payload')).toBeNull();
    expect(decodeShareState('#other=123')).toBeNull();
  });
});
