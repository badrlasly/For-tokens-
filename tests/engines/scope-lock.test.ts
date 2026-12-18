import { describe, expect, it } from 'vitest';
import { buildScopeLockedPrompt, scrubFolklore } from '../../src/lib/engines/scope-lock';

describe('scope-lock prompt builder', () => {
  it('detects and annotates folklore phrases without silent mutation', () => {
    const raw =
      "Please think step by step and consider multiple approaches to fix the webhook signature check. Clean up while you're there and double check everything thoroughly.";
    const { cleaned, matches } = scrubFolklore(raw);

    expect(matches.length).toBeGreaterThanOrEqual(4);
    expect(matches.map((m) => m.id)).toEqual(
      expect.arrayContaining([
        'think-step-by-step',
        'consider-multiple-approaches',
        'clean-up-while-there',
        'double-check-thoroughly',
      ])
    );
    expect(cleaned.toLowerCase()).not.toContain('think step by step');
    expect(cleaned.toLowerCase()).not.toContain('consider multiple approaches');
    expect(cleaned).toContain('webhook signature check');
  });

  it('assembles primacy-to-recency structure ending with be brief.', () => {
    const res = buildScopeLockedPrompt({
      rawPrompt: 'Think step by step and fix null crash in src/auth/jwt.ts',
      targetIde: 'claude-code',
      taskType: 'bug-fix',
      targetFiles: ['src/auth/jwt.ts', 'tests/auth.test.ts'],
      verifyCommand: 'npm test -- tests/auth.test.ts',
      options: {
        noRefactor: true,
        stopBroadSearch: true,
        twoStrikeBreaker: true,
        beBriefOutput: true,
      },
    });

    const goalIdx = res.assembledPrompt.indexOf('Goal:');
    const scopeIdx = res.assembledPrompt.indexOf('Scope:');
    const constraintsIdx = res.assembledPrompt.indexOf('Constraints:');
    const verifyIdx = res.assembledPrompt.indexOf('Verify:');
    const outputIdx = res.assembledPrompt.indexOf('Output:');

    expect(goalIdx).toBe(0);
    expect(scopeIdx).toBeGreaterThan(goalIdx);
    expect(constraintsIdx).toBeGreaterThan(scopeIdx);
    expect(verifyIdx).toBeGreaterThan(constraintsIdx);
    expect(outputIdx).toBeGreaterThan(verifyIdx);
    expect(res.assembledPrompt.endsWith('be brief.')).toBe(true);
    expect(res.assembledPrompt).toContain('Edit ONLY these files: src/auth/jwt.ts, tests/auth.test.ts');
    expect(res.assembledPrompt).toContain('Two-strike circuit breaker');
    expect(res.removedFolklore.length).toBe(1);
  });
});
