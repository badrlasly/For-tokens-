import { siteConfig } from '../../config/site';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const linkProps = (path: string) => ({
    href: path,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      onNavigate(path);
    },
  });

  return (
    <footer className="mt-24 border-t border-white/[0.08] bg-black">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 pt-16 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Brand summary */}
          <div className="md:col-span-4 space-y-3">
            <a
              {...linkProps('/')}
              className="font-display text-lg font-semibold tracking-tight text-white inline-block"
            >
              {siteConfig.name}
            </a>
            <p className="text-sm text-white/50 max-w-xs leading-relaxed">
              {siteConfig.tagline}. Open-source, MIT-licensed, and 100% browser-local.
            </p>
          </div>

          {/* 4 clean nav columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <nav aria-label="IDE Rules" className="space-y-2.5">
              <h4 className="font-medium text-white text-xs">IDE Rules</h4>
              <ul className="space-y-2 text-white/55 text-xs">
                <li>
                  <a {...linkProps('/rules/cursor')} className="hover:text-white transition-colors">
                    Cursor Rules
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/rules/google-antigravity')}
                    className="hover:text-white transition-colors"
                  >
                    Google Antigravity
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/rules/claude-code')}
                    className="hover:text-white transition-colors"
                  >
                    Claude Code
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/rules/devin-desktop')}
                    className="hover:text-white transition-colors"
                  >
                    Devin / Windsurf
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Model Costs" className="space-y-2.5">
              <h4 className="font-medium text-white text-xs">Cost Models</h4>
              <ul className="space-y-2 text-white/55 text-xs">
                <li>
                  <a
                    {...linkProps('/cost/claude-sonnet-5-5')}
                    className="hover:text-white transition-colors"
                  >
                    Claude Sonnet 5.5
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/cost/claude-haiku-5-5')}
                    className="hover:text-white transition-colors"
                  >
                    Claude Haiku 5.5
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/cost/gpt-6-1-terra')}
                    className="hover:text-white transition-colors"
                  >
                    GPT-6.1 Terra
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/cost/gemini-4-argon')}
                    className="hover:text-white transition-colors"
                  >
                    Gemini 4 Argon
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/cost/gemini-3-8-flash')}
                    className="hover:text-white transition-colors"
                  >
                    Gemini 3.8 Flash
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Research Guides" className="space-y-2.5">
              <h4 className="font-medium text-white text-xs">Guides</h4>
              <ul className="space-y-2 text-white/55 text-xs">
                <li>
                  <a
                    {...linkProps('/guides/arabic-nfd-token-tax')}
                    className="hover:text-white transition-colors"
                  >
                    Arabic NFD Token Tax
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/guides/mcp-deferred-loading')}
                    className="hover:text-white transition-colors"
                  >
                    MCP Deferred Loading
                  </a>
                </li>
                <li>
                  <a
                    {...linkProps('/guides/json-minification-uuid-aliasing')}
                    className="hover:text-white transition-colors"
                  >
                    JSON Minify & UUIDs
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Project Links" className="space-y-2.5">
              <h4 className="font-medium text-white text-xs">Open Source</h4>
              <ul className="space-y-2 text-white/55 text-xs">
                <li>
                  <a
                    href={siteConfig.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    GitHub Repository
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.discussionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Discussions
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.sponsorUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Sponsor
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${siteConfig.sponsorEmail}`}
                    className="hover:text-white transition-colors"
                  >
                    Contact
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/45">
          <p>{siteConfig.copyright}</p>
          <p>Zero backend · Zero telemetry · MIT License</p>
        </div>
      </div>
    </footer>
  );
}
