import LZString from 'lz-string';
import { ShareStateSchema, type ShareState } from './engines/types';

const HASH_PREFIX = '#s=';

export function encodeShareState(state: ShareState): string {
  const validated = ShareStateSchema.parse(state);
  const json = JSON.stringify(validated);
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `${HASH_PREFIX}${compressed}`;
}

export function decodeShareState(hash: string): ShareState | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  const payload = hash.slice(HASH_PREFIX.length).trim();
  if (!payload) return null;
  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(payload);
    if (!decompressed) return null;
    const parsed: unknown = JSON.parse(decompressed);
    const result = ShareStateSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
