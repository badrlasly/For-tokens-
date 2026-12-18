import { ShieldAlert } from 'lucide-react';
import type { SecretMatch } from '../../lib/engines/types';

interface SecretWarningBannerProps {
  matches: SecretMatch[];
  contextLabel?: string;
}

export function SecretWarningBanner({
  matches,
  contextLabel = 'Before copying or generating a #s= share link',
}: SecretWarningBannerProps) {
  if (matches.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-400/30 bg-red-500/[0.08] px-4 py-3 text-sm"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-red-200">
            Local secret pre-check flagged {matches.length}{' '}
            {matches.length === 1 ? 'potential credential' : 'potential credentials'}
          </p>
          <p className="text-xs text-red-200/75 mt-0.5">
            {contextLabel}: strip keys, tokens, or connection URIs first. Nothing has left your
            browser.
          </p>
          <ul className="mt-2 space-y-1 text-xs font-mono text-red-100/90">
            {matches.slice(0, 5).map((m, idx) => (
              <li key={`${m.type}-${m.line}-${idx}`} className="truncate">
                Line {m.line} · {m.label} ({m.preview})
              </li>
            ))}
            {matches.length > 5 && (
              <li className="text-red-200/70">+{matches.length - 5} more detected</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
