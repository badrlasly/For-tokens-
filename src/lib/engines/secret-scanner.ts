import type { SecretMatch } from './types';

interface SecretRule {
  type: SecretMatch['type'];
  label: string;
  regex: RegExp;
}

const SECRET_RULES: SecretRule[] = [
  {
    type: 'private-key',
    label: 'PEM Private Key',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    type: 'api-key',
    label: 'Anthropic / OpenAI API Key',
    regex: /\b(?:sk-ant-[a-zA-Z0-9_-]{16,}|sk-(?:proj-|live-|test-)?[a-zA-Z0-9_-]{20,})\b/g,
  },
  {
    type: 'api-key',
    label: 'Google / Gemini API Key',
    regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g,
  },
  {
    type: 'api-key',
    label: 'GitHub Token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[0-9A-Za-z_]{20,}\b/g,
  },
  {
    type: 'api-key',
    label: 'AWS Access Key ID',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    type: 'jwt',
    label: 'JSON Web Token (JWT)',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    type: 'bearer-token',
    label: 'Bearer Authorization Header',
    regex: /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/g,
  },
  {
    type: 'db-uri',
    label: 'Database Connection URI',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\/[^\s"'`<>]{6,}@[^\s"'`<>]+/gi,
  },
  {
    type: 'email',
    label: 'Email Address',
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  },
];

function redactPreview(raw: string): string {
  if (raw.length <= 12) {
    return `${raw.slice(0, 3)}***${raw.slice(-2)}`;
  }
  return `${raw.slice(0, 6)}•••${raw.slice(-4)}`;
}

export function scanSecrets(text: string): SecretMatch[] {
  if (!text) return [];
  const matches: SecretMatch[] = [];
  const seen = new Set<string>();
  const lines = text.split(/\r?\n/);

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    for (const rule of SECRET_RULES) {
      rule.regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = rule.regex.exec(lineText)) !== null) {
        const raw = m[0];
        // Ignore obvious doc placeholders
        if (
          /example\.com|your-?key|placeholder|MY_GEMINI_API_KEY|scopelock\.dev/i.test(raw)
        ) {
          continue;
        }
        // Avoid double-matching user:pass@host inside a database URI as an email
        if (rule.type === 'email') {
          const prefix = lineText.slice(Math.max(0, m.index - 24), m.index);
          if (/:\/\/[^/\s]*$/.test(prefix)) {
            continue;
          }
        }
        const key = `${rule.type}:${lineNum}:${raw}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({
            type: rule.type,
            label: rule.label,
            preview: redactPreview(raw),
            line: lineNum,
          });
        }
      }
    }
  });

  return matches;
}

export function hasHighRiskSecrets(matches: SecretMatch[]): boolean {
  return matches.some((m) => m.type !== 'email');
}
