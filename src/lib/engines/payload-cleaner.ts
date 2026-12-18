import { estimateApproxTokens } from './scope-lock';
import type {
  PayloadCleanerOptions,
  PayloadCleanerResult,
  UuidAliasEntry,
} from './types';

const RFC_UUID_REGEX =
  /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}\b/g;

function countCodePoints(text: string): number {
  let count = 0;
  for (const _cp of text) {
    count++;
  }
  return count;
}

export function cleanPayloadLossless(
  rawInput: string,
  options: PayloadCleanerOptions
): PayloadCleanerResult {
  const charsBefore = rawInput.length;
  const codePointsBefore = countCodePoints(rawInput);
  const estimatedTokensBefore = estimateApproxTokens(rawInput);

  let working = rawInput;
  let nfdDetected = false;
  let combiningMarksReduced = 0;

  // 1. Unicode NFC Normalization (lossless canonical composition)
  const nfcCandidate = working.normalize('NFC');
  if (nfcCandidate !== working) {
    nfdDetected = true;
    const beforeCp = countCodePoints(working);
    const afterCp = countCodePoints(nfcCandidate);
    combiningMarksReduced = Math.max(0, beforeCp - afterCp);
    if (options.normalizeNfc) {
      working = nfcCandidate;
    }
  }

  // 2. Lossless JSON Minification (never corrupts invalid JSON)
  let jsonValid: boolean | null = null;
  let jsonNotice: string | null = null;
  let jsonSavedChars = 0;

  if (options.minifyJson && working.trim().length > 0) {
    const trimmed = working.trim();
    const looksJson = trimmed.startsWith('{') || trimmed.startsWith('[');
    if (looksJson) {
      try {
        const parsed = JSON.parse(trimmed);
        const minified = JSON.stringify(parsed);
        jsonValid = true;
        jsonSavedChars = Math.max(0, working.length - minified.length);
        working = minified;
      } catch (err) {
        jsonValid = false;
        jsonNotice =
          err instanceof Error
            ? `Invalid JSON left untouched (${err.message}).`
            : 'Invalid JSON left untouched.';
      }
    } else {
      jsonValid = null;
      jsonNotice = 'Input is plain text (not JSON); JSON minification skipped safely.';
    }
  }

  // 3. Reversible RFC UUID -> Short-Int Aliaser
  const uuidAliases: UuidAliasEntry[] = [];
  let uuidTotalReplacements = 0;

  if (options.aliasUuids) {
    const map = new Map<string, UuidAliasEntry>();
    let counter = 1;

    working = working.replace(RFC_UUID_REGEX, (matched) => {
      const normalizedKey = matched.toLowerCase();
      let entry = map.get(normalizedKey);
      if (!entry) {
        const alias =
          options.uuidAliasStyle === 'dollar' ? `$${counter}` : `${counter}`;
        entry = { alias, original: matched, occurrences: 0 };
        map.set(normalizedKey, entry);
        uuidAliases.push(entry);
        counter++;
      }
      entry.occurrences++;
      uuidTotalReplacements++;
      return entry.alias;
    });
  }

  const decodeMapText =
    uuidAliases.length > 0
      ? JSON.stringify(
          Object.fromEntries(uuidAliases.map((e) => [e.alias, e.original])),
          null,
          2
        )
      : '';

  const charsAfter = working.length;
  const codePointsAfter = countCodePoints(working);
  const estimatedTokensAfter = estimateApproxTokens(working);

  return {
    output: working,
    decodeMapText,
    jsonValid,
    jsonNotice,
    jsonSavedChars,
    uuidAliases,
    uuidTotalReplacements,
    nfdDetected,
    codePointsBefore,
    codePointsAfter,
    combiningMarksReduced,
    charsBefore,
    charsAfter,
    estimatedTokensBefore,
    estimatedTokensAfter,
  };
}
