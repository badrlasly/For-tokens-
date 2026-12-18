import { useCallback, useEffect, useState } from 'react';
import { ArchitectureSection } from './components/landing/ArchitectureSection';
import { FaqAndRoutes } from './components/landing/FaqAndRoutes';
import { Hero } from './components/landing/Hero';
import { LiveProofStats } from './components/landing/LiveProofStats';
import { SponsorSlot } from './components/landing/SponsorSlot';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { WorkbenchShell } from './components/workbench/WorkbenchShell';
import { siteConfig } from './config/site';
import { CostPage } from './pages/CostPage';
import { GuidePage } from './pages/GuidePage';
import { RulesPage } from './pages/RulesPage';

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/rules/')) {
    const slug = pathname.replace('/rules/', '');
    return `${slug} Rules & Turn-1 Tax Guide — ${siteConfig.name}`;
  }
  if (pathname.startsWith('/cost/')) {
    const slug = pathname.replace('/cost/', '');
    return `${slug} KV-Cache Loop Cost Calculator — ${siteConfig.name}`;
  }
  if (pathname.startsWith('/guides/')) {
    const slug = pathname.replace('/guides/', '');
    return `${slug.replace(/-/g, ' ')} — ${siteConfig.name}`;
  }
  return `${siteConfig.name} — ${siteConfig.tagline}`;
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = getPageTitle(pathname);
  }, [pathname]);

  const navigate = useCallback((target: string) => {
    if (target.startsWith('/#')) {
      const anchor = target.slice(2);
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
        setPathname('/');
        window.setTimeout(() => {
          document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (target !== window.location.pathname) {
      window.history.pushState({}, '', target);
      setPathname(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const renderMain = () => {
    if (pathname.startsWith('/rules/')) {
      const ideSlug = pathname.slice('/rules/'.length).replace(/\/$/, '');
      return <RulesPage ideSlug={ideSlug} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/cost/')) {
      const modelSlug = pathname.slice('/cost/'.length).replace(/\/$/, '');
      return <CostPage modelSlug={modelSlug} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/guides/')) {
      const guideSlug = pathname.slice('/guides/'.length).replace(/\/$/, '');
      return <GuidePage slug={guideSlug} onNavigate={navigate} />;
    }

    return (
      <>
        <Hero />
        <WorkbenchShell />
        <LiveProofStats />
        <ArchitectureSection />
        <SponsorSlot />
        <FaqAndRoutes onNavigate={navigate} />
      </>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar currentPath={pathname} onNavigate={navigate} />
      <main className="flex-1">{renderMain()}</main>
      <Footer onNavigate={navigate} />
    </div>
  );
}
