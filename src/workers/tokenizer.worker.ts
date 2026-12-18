/// <reference lib="webworker" />
import { getEncoding, type Tiktoken } from 'js-tiktoken';
import type { TokenCountResult, TokenizerFamily } from '../lib/engines/types';

interface WorkerRequest {
  requestId: number;
  text: string;
  family: TokenizerFamily;
}

interface WorkerResponse {
  requestId: number;
  result: TokenCountResult;
}

const encoderCache = new Map<string, Tiktoken>();

function getOrLoadEncoder(encodingName: 'cl100k_base' | 'o200k_base'): Tiktoken {
  const cached = encoderCache.get(encodingName);
  if (cached) return cached;
  const enc = getEncoding(encodingName);
  encoderCache.set(encodingName, enc);
  return enc;
}

function countTokensForFamily(text: string, family: TokenizerFamily): TokenCountResult {
  if (!text) {
    return {
      family,
      exact: family === 'cl100k_base' || family === 'o200k_base' || family === 'o200k_harmony',
      tokens: 0,
      label:
        family === 'cl100k_base' || family === 'o200k_base' || family === 'o200k_harmony'
          ? `Exact (js-tiktoken · ${family})`
          : 'Estimated (calibrated offline)',
    };
  }

  if (family === 'cl100k_base') {
    const enc = getOrLoadEncoder('cl100k_base');
    const tokens = enc.encode(text).length;
    return {
      family,
      exact: true,
      tokens,
      label: 'Exact (js-tiktoken · cl100k_base)',
    };
  }

  if (family === 'o200k_base' || family === 'o200k_harmony') {
    const enc = getOrLoadEncoder('o200k_base');
    const tokens = enc.encode(text).length;
    return {
      family,
      exact: true,
      tokens,
      label: `Exact (js-tiktoken · ${family})`,
      note:
        family === 'o200k_harmony'
          ? 'Counts base o200k BPE tokens locally; chat framing special tokens add ~4–8 tokens per message.'
          : undefined,
    };
  }

  // Calibrated offline estimates for providers without published offline tokenizers
  const baseEnc = getOrLoadEncoder('o200k_base');
  const baseCount = baseEnc.encode(text).length;

  if (family === 'anthropic_estimated') {
    // Claude 4.7+/5.x emit roughly ~30% more tokens than legacy Claude / o200k baseline
    const tokens = Math.round(baseCount * 1.3);
    const rangeMin = Math.round(baseCount * 1.22);
    const rangeMax = Math.round(baseCount * 1.38);
    return {
      family,
      exact: false,
      tokens,
      rangeMin,
      rangeMax,
      label: 'Estimated (~Claude 5.x range)',
      note: 'Anthropic publishes no offline tokenizer; Claude 4.7+/5.x emit ~30% more tokens than older Claude releases. Verify exact counts via Anthropic count_tokens.',
    };
  }

  if (family === 'google_estimated') {
    const tokens = Math.round(baseCount * 1.05);
    const rangeMin = Math.round(baseCount * 0.97);
    const rangeMax = Math.round(baseCount * 1.13);
    return {
      family,
      exact: false,
      tokens,
      rangeMin,
      rangeMax,
      label: 'Estimated (~Gemini SentencePiece)',
      note: 'Google publishes no offline tokenizer for Gemini 3.x/4. Verify exact counts via Google countTokens.',
    };
  }

  const tokens = Math.round(baseCount * 1.08);
  return {
    family,
    exact: false,
    tokens,
    rangeMin: Math.round(baseCount * 1.0),
    rangeMax: Math.round(baseCount * 1.16),
    label: 'Estimated (calibrated offline)',
    note: 'Provider does not publish an offline tokenizer; calibrated from o200k_base BPE.',
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, text, family } = event.data;
  const result = countTokensForFamily(text, family);
  const response: WorkerResponse = { requestId, result };
  self.postMessage(response);
};
