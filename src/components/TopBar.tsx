import { useEffect, useRef, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

export type WorkspaceView =
  | 'simulator'
  | 'atlas'
  | 'rehearsal'
  | 'calibration'
  | 'about'
  | 'methodology'
  | 'privacy'
  | 'terms';

interface TopBarProps {
  activeView: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  onOpenNewSimulation: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceView; href: string; label: string }> = [
  { id: 'simulator', href: '/', label: 'Simulator' },
  { id: 'atlas', href: '/atlas', label: 'Atlas' },
  { id: 'rehearsal', href: '/rehearsal', label: 'Rehearsal' },
  { id: 'calibration', href: '/calibration', label: 'Calibration' },
];

export function TopBar({ activeView, onNavigate, onOpenNewSimulation }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  // Passive rAF scroll progress bar with cached maxScroll (no forced reflow during scroll)
  useEffect(() => {
    let rafId = 0;
    let maxScroll = 0;

    const measure = () => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (progressRef.current) {
        const ratio = maxScroll > 24 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const updateProgress = () => {
      rafId = 0;
      const el = progressRef.current;
      if (!el) return;
      const ratio = maxScroll > 24 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeView]);

  const handleSelectView = (view: WorkspaceView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const isHeroCtaVisible = activeView === 'simulator' || activeView === 'atlas';

  return (
    <header className="sticky top-0 z-30 border-b border-teal-200/15 bg-[#070C18]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleSelectView('simulator');
          }}
          className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 rounded-md py-1.5"
        >
          <BrandMark className="h-8 w-8 shrink-0 transition-transform duration-200 ease-out group-hover:scale-[1.06]" />
          <span className="font-display text-[21px] font-bold leading-none tracking-[-0.03em] text-white transition-opacity duration-200 group-hover:opacity-95">
            fork
            <span className="bg-gradient-to-r from-teal-200 via-cyan-200 to-sky-300 bg-clip-text text-transparent">
              linx
            </span>
          </span>
        </a>

        {/* Zone 2: 4 concise crawlable single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectView(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex min-h-[44px] items-center text-sm font-medium tracking-[0.01em] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[10px] h-0.5 bg-gradient-to-r from-teal-300 to-sky-400 transition-transform duration-200 ease-out origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenNewSimulation();
            }}
            aria-label="Simulate a Decision"
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070C18] whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm ${
              isHeroCtaVisible
                ? 'border border-white/25 bg-white/5 text-white hover:border-white/50 hover:bg-white/10'
                : 'bg-white text-slate-950 hover:bg-sky-100'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Simulate</span>
            <span className="hidden sm:inline">Simulate a Decision</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible dark mobile drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#0B1221] px-4 py-3 md:hidden"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectView(item.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center rounded-lg px-3.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-500/15 text-sky-300 font-semibold'
                        : 'text-slate-200 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      {/* Hairline scroll-progress indicator driven via rAF + scaleX */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
      >
        <div
          ref={progressRef}
          className="scroll-progress-bar h-full w-full bg-gradient-to-r from-[#0a8da8] via-teal-300 to-sky-400"
        />
      </div>
    </header>
  );
}
