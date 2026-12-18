import { estimateApproxTokens } from './scope-lock';
import type { TokenCountResult, TokenizerFamily } from './types';

interface PendingRequest {
  resolve: (result: TokenCountResult) => void;
  reject: (err: Error) => void;
  channel: string;
}

class TokenizerClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingRequest>();
  private latestByChannel = new Map<string, number>();

  private ensureWorker(): Worker | null {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return null;
    }
    if (!this.worker) {
      this.worker = new Worker(
        new URL('../../workers/tokenizer.worker.ts', import.meta.url),
        { type: 'module' }
      );
      this.worker.onmessage = (
        event: MessageEvent<{ requestId: number; result: TokenCountResult }>
      ) => {
        const { requestId, result } = event.data;
        const entry = this.pending.get(requestId);
        if (!entry) return;
        this.pending.delete(requestId);
        // Drop stale responses if a newer request superseded this channel
        if (this.latestByChannel.get(entry.channel) !== requestId) {
          return;
        }
        entry.resolve(result);
      };
      this.worker.onerror = () => {
        for (const [, entry] of this.pending) {
          entry.reject(new Error('Tokenizer worker encountered an error'));
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  public countTokens(
    text: string,
    family: TokenizerFamily,
    channel = 'default'
  ): Promise<TokenCountResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      const approx = estimateApproxTokens(text);
      return Promise.resolve({
        family,
        exact: false,
        tokens: approx,
        rangeMin: Math.round(approx * 0.9),
        rangeMax: Math.round(approx * 1.1),
        label: 'Estimated (fallback)',
      });
    }

    const requestId = this.nextId++;
    this.latestByChannel.set(channel, requestId);

    return new Promise<TokenCountResult>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject, channel });
      worker.postMessage({ requestId, text, family });
    });
  }
}

export const tokenizerClient = new TokenizerClient();
