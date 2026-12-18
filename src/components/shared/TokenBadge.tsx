import type { TokenCountResult } from '../../lib/engines/types';

interface TokenBadgeProps {
  result: TokenCountResult;
  pending?: boolean;
  prefix?: string;
}

export function TokenBadge({ result, pending = false, prefix }: TokenBadgeProps) {
  const mainCount = result.exact
    ? `${result.tokens.toLocaleString()} tok`
    : result.rangeMin !== undefined && result.rangeMax !== undefined
      ? `~${result.tokens.toLocaleString()} tok (${result.rangeMin.toLocaleString()}–${result.rangeMax.toLocaleString()})`
      : `~${result.tokens.toLocaleString()} tok`;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
      {prefix && <span className="text-white/50">{prefix}</span>}
      <span className="font-mono tabular-nums font-medium text-white">
        {mainCount}
      </span>
      <span aria-hidden="true" className="text-white/25">
        ·
      </span>
      <span className={result.exact ? 'text-emerald-400' : 'text-amber-300'}>
        {pending && result.label === 'Counting…' ? 'Worker tokenizing…' : result.label}
      </span>
    </div>
  );
}
