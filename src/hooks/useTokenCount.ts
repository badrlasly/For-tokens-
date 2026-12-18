import { useEffect, useState } from 'react';
import { estimateApproxTokens } from '../lib/engines/scope-lock';
import { tokenizerClient } from '../lib/engines/tokenizer-client';
import type { TokenCountResult, TokenizerFamily } from '../lib/engines/types';

export function useTokenCount(
  text: string,
  family: TokenizerFamily,
  channel: string
): { count: TokenCountResult; pending: boolean } {
  const [count, setCount] = useState<TokenCountResult>(() => {
    const approx = estimateApproxTokens(text);
    return {
      family,
      exact: false,
      tokens: approx,
      label: 'Counting…',
    };
  });
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    setPending(true);
    const timer = window.setTimeout(() => {
      tokenizerClient
        .countTokens(text, family, channel)
        .then((res) => {
          if (!active) return;
          setCount(res);
          setPending(false);
        })
        .catch(() => {
          if (!active) return;
          const approx = estimateApproxTokens(text);
          setCount({
            family,
            exact: false,
            tokens: approx,
            label: 'Estimated (fallback)',
          });
          setPending(false);
        });
    }, 110);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [text, family, channel]);

  return { count, pending };
}
