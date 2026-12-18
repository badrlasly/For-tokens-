import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useState } from 'react';
import type { TokenizerFamily } from '../../lib/engines/types';
import { CopyButton } from './CopyButton';

interface CurlSnippetDrawerProps {
  family: TokenizerFamily;
  sampleText: string;
}

export function CurlSnippetDrawer({ family, sampleText }: CurlSnippetDrawerProps) {
  const [open, setOpen] = useState(false);

  if (family !== 'anthropic_estimated' && family !== 'google_estimated') {
    return null;
  }

  const trimmedPreview = (sampleText || 'Your prompt text here')
    .slice(0, 220)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');

  const isAnthropic = family === 'anthropic_estimated';
  const title = isAnthropic
    ? 'Verify exact count via Anthropic count_tokens'
    : 'Verify exact count via Google countTokens';

  const snippet = isAnthropic
    ? `curl https://api.anthropic.com/v1/messages/count_tokens \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "content-type: application/json" \\
  -d '{
    "model": "claude-sonnet-5-5",
    "messages": [{"role": "user", "content": "${trimmedPreview}"}]
  }'`
    : `curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-argon:countTokens?key=$GEMINI_API_KEY" \\
  -H "content-type: application/json" \\
  -d '{
    "contents": [{"parts": [{"text": "${trimmedPreview}"}]}]
  }'`;

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <Terminal className="h-3.5 w-3.5" />
        <span>{title}</span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="mt-2.5 obsidian-well p-3.5">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs text-white/60">
              {isAnthropic
                ? 'Run locally against Anthropic count_tokens (ScopeLock never calls external APIs)'
                : 'Run locally against Google countTokens (ScopeLock never calls external APIs)'}
            </span>
            <CopyButton text={snippet} label="Copy curl" variant="secondary" />
          </div>
          <pre className="text-xs font-mono text-white/85 overflow-x-auto leading-relaxed">
            {snippet}
          </pre>
        </div>
      )}
    </div>
  );
}
