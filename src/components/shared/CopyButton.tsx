import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  onAfterCopy?: () => void;
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'secondary',
  disabled = false,
  onAfterCopy,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text || disabled) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onAfterCopy?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy inside restricted iframe environments
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onAfterCopy?.();
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const styles =
    variant === 'primary'
      ? 'bg-white text-black hover:bg-white/90'
      : variant === 'ghost'
        ? 'bg-transparent text-white/75 hover:text-white hover:bg-white/[0.06]'
        : 'bg-white/[0.06] text-white border border-white/[0.12] hover:bg-white/[0.1]';

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${styles}`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
