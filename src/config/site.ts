export const siteConfig = {
  name: 'ScopeLock',
  tagline: 'Context & Loop Control Workbench',
  description:
    'Open-source, client-side workbench for scope-locking agent prompts, auditing IDE rules and MCP token taxes, lossless payload cleaning, and simulating quadratic KV-cache loop economics.',
  url: 'https://scopelock.dev',
  repoUrl: 'https://github.com/scopelock-dev/scopelock',
  discussionsUrl: 'https://github.com/scopelock-dev/scopelock/discussions',
  issuesUrl: 'https://github.com/scopelock-dev/scopelock/issues',
  license: 'MIT',
  sponsorEmail: 'sponsors@scopelock.dev',
  sponsorUrl: 'https://github.com/sponsors/scopelock-dev',
  social: {
    github: 'https://github.com/scopelock-dev/scopelock',
    x: 'https://x.com/scopelockdev',
  },
  copyright: '© 2026 ScopeLock Contributors. MIT Licensed.',
} as const;

export type SiteConfig = typeof siteConfig;
