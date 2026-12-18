import { siteConfig } from '../../config/site';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (path.startsWith('http')) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 h-[72px] obsidian-glass border-b border-white/[0.06]">
      <div className="mx-auto max-w-[1280px] h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="font-display text-[17px] font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {siteConfig.name}
        </a>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7 text-sm">
          <a
            href="/#workbench"
            onClick={(e) => handleLink(e, '/#workbench')}
            className="text-white/65 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Workbench
          </a>
          <a
            href="/rules/cursor"
            onClick={(e) => handleLink(e, '/rules/cursor')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentPath.startsWith('/rules/')
                ? 'text-white font-medium'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Rules
          </a>
          <a
            href="/cost/claude-sonnet-5-5"
            onClick={(e) => handleLink(e, '/cost/claude-sonnet-5-5')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentPath.startsWith('/cost/')
                ? 'text-white font-medium'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Pricing
          </a>
          <a
            href="/guides/arabic-nfd-token-tax"
            onClick={(e) => handleLink(e, '/guides/arabic-nfd-token-tax')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              currentPath.startsWith('/guides/')
                ? 'text-white font-medium'
                : 'text-white/65 hover:text-white'
            }`}
          >
            Guides
          </a>
          <a
            href="/#faq"
            onClick={(e) => handleLink(e, '/#faq')}
            className="text-white/65 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          {currentPath === '/' ? (
            <a
              href={siteConfig.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-white text-black px-4 py-2 text-xs font-medium hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              Star on GitHub
            </a>
          ) : (
            <a
              href="/#workbench"
              onClick={(e) => handleLink(e, '/#workbench')}
              className="inline-flex items-center justify-center rounded-full bg-white text-black px-4 py-2 text-xs font-medium hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              Open Workbench
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
