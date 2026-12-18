import folkloreCatalog from '../../data/folklore-patterns.json';
import type {
  FolkloreMatch,
  FolklorePattern,
  ScopeLockInput,
  ScopeLockResult,
  TargetIde,
  TaskType,
} from './types';

const PATTERNS: FolklorePattern[] = folkloreCatalog.patterns as FolklorePattern[];

export function estimateApproxTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // ~3.8 chars per token heuristic for English + code punctuation
  return Math.max(1, Math.ceil(trimmed.length / 3.8));
}

const IDE_NOTES: Record<TargetIde, string> = {
  'google-antigravity':
    'Antigravity: keeps rules prefix under 20K tokens while bounding multi-file tool traversal.',
  cursor:
    'Cursor: locks edits to explicit files instead of broad @Codebase scans and always-apply bloat.',
  'claude-code':
    'Claude Code: minimizes tool turns to preserve 5m/1h prompt cache and avoid quadratic reads.',
  'devin-desktop':
    'Devin / Windsurf: constrains workspace exploration so session loops stay within 12K rule budgets.',
  copilot:
    'GitHub Copilot: focuses edits on declared paths and a single verification command.',
  generic:
    'Generic Agent: enforces primacy-to-recency scope boundaries and deterministic exit conditions.',
};

const TASK_VERB: Record<TaskType, string> = {
  'bug-fix': 'Fix the root cause with the smallest safe patch.',
  feature: 'Implement the requested behavior using existing project patterns.',
  'single-file-edit': 'Apply the requested change strictly inside the single target file.',
  'explain-only': 'Answer with file paths and line references only. Do not edit any files.',
};

export function scrubFolklore(rawPrompt: string): {
  cleaned: string;
  matches: FolkloreMatch[];
} {
  let working = rawPrompt;
  const matches: FolkloreMatch[] = [];

  for (const pattern of PATTERNS) {
    const regex = new RegExp(pattern.regex, 'gi');
    let m: RegExpExecArray | null;
    while ((m = regex.exec(rawPrompt)) !== null) {
      matches.push({
        id: pattern.id,
        matchedText: m[0],
        phrase: pattern.phrase,
        category: pattern.category,
        rationale: pattern.rationale,
        index: m.index,
      });
    }
    working = working.replace(regex, '');
  }

  matches.sort((a, b) => a.index - b.index);

  // Clean up orphaned punctuation, dangling conjunctions, and double spaces left after scrubbing
  let cleaned = working
    .replace(/\b(and|then|also)\s+(and|then|also)\b/gi, '$1')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/([,.;])\s*([,.;])+/g, '$1')
    .replace(/,\s*(and|then)\s*([.!?]|$)/gi, '$2')
    .replace(/\b(and|then)\s*([.!?]|$)/gi, '$2')
    .replace(/^\s*(?:[,.;:-]+\s*)?(?:(?:and|then|also|to)\s+)+/i, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.\s*\./g, '.')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleaned.length > 0 && /^[a-z]/.test(cleaned)) {
    cleaned = cleaned[0].toUpperCase() + cleaned.slice(1);
  }

  return { cleaned, matches };
}

export function buildScopeLockedPrompt(input: ScopeLockInput): ScopeLockResult {
  const { cleaned, matches } = scrubFolklore(input.rawPrompt);
  const goalText = cleaned || input.rawPrompt.trim() || 'Describe the exact task goal here.';
  const cleanFiles = input.targetFiles
    .map((f) => f.trim())
    .filter((f) => f.length > 0);
  const verifyCmd = input.verifyCommand.trim();

  const addedControlLines: string[] = [];

  // Primacy zone: Goal + explicit Scope at the top
  const sections: string[] = [];
  sections.push(`Goal:\n${goalText}\n${TASK_VERB[input.taskType]}`);

  if (input.taskType === 'explain-only') {
    const scopeLine =
      cleanFiles.length > 0
        ? `Read-only scope: inspect only ${cleanFiles.join(', ')}. Do not modify files or run writes.`
        : 'Read-only scope: inspect only the files directly tied to the question. Do not modify files.';
    sections.push(`Scope:\n- ${scopeLine}`);
    addedControlLines.push(scopeLine);
  } else if (cleanFiles.length > 0) {
    const scopeLine = `Edit ONLY these files: ${cleanFiles.join(', ')}. Ask before touching any other file.`;
    sections.push(`Scope:\n- ${scopeLine}`);
    addedControlLines.push(scopeLine);
  } else {
    const scopeLine =
      'Edit ONLY the minimum files directly required for this goal. Ask before modifying any adjacent file.';
    sections.push(`Scope:\n- ${scopeLine}`);
    addedControlLines.push(scopeLine);
  }

  // Middle zone: Tight Constraints
  const constraints: string[] = ['Reuse existing types, helpers, and conventions in this repository.'];
  if (input.options.noRefactor && input.taskType !== 'explain-only') {
    constraints.push('Keep a minimal diff: no opportunistic refactors, renames, or formatting sweeps.');
  }
  if (input.options.stopBroadSearch) {
    constraints.push(
      'Do not scan the full repository; read only target files and direct imports.'
    );
  }
  if (input.options.twoStrikeBreaker) {
    constraints.push(
      'Two-strike circuit breaker: if verification fails twice, stop and report the exact blocker instead of looping.'
    );
  }
  addedControlLines.push(...constraints);
  sections.push(`Constraints:\n${constraints.map((c) => `- ${c}`).join('\n')}`);

  // Verify zone: single deterministic verification command
  if (verifyCmd && input.taskType !== 'explain-only') {
    const verifyLine = `Run \`${verifyCmd}\` once after the edit and report pass/fail output.`;
    sections.push(`Verify:\n- ${verifyLine}`);
    addedControlLines.push(verifyLine);
  } else if (input.taskType !== 'explain-only') {
    const verifyLine = 'Run the narrowest targeted test or typecheck for the touched file once.';
    sections.push(`Verify:\n- ${verifyLine}`);
    addedControlLines.push(verifyLine);
  }

  // Recency zone: concise output ending with "be brief."
  const outputLines: string[] = [
    input.taskType === 'explain-only'
      ? 'Return direct file:line citations and root cause only.'
      : 'Return changed file paths, 1-line summary of the fix, and verification status.',
  ];
  if (input.options.beBriefOutput) {
    outputLines.push('be brief.');
  }
  addedControlLines.push(...outputLines);
  sections.push(`Output:\n${outputLines.join('\n')}`);

  const assembledPrompt = sections.join('\n\n');
  const estimatedRawTokens = estimateApproxTokens(input.rawPrompt);
  const estimatedAssembledTokens = estimateApproxTokens(assembledPrompt);
  const addedControlTokensEstimate = estimateApproxTokens(addedControlLines.join('\n'));

  return {
    scrubbedGoal: goalText,
    assembledPrompt,
    removedFolklore: matches,
    addedControlLines,
    rawCharCount: input.rawPrompt.length,
    assembledCharCount: assembledPrompt.length,
    estimatedRawTokens,
    estimatedAssembledTokens,
    addedControlTokensEstimate,
    ideHeaderNote: IDE_NOTES[input.targetIde],
  };
}
