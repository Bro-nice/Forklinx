import { Plus } from 'lucide-react';

export type WorkspaceView = 'simulator' | 'atlas' | 'rehearsal' | 'calibration';

interface TopBarProps {
  activeView: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
  onOpenNewSimulation: () => void;
}

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string }> = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'atlas', label: 'Atlas' },
  { id: 'rehearsal', label: 'Rehearsal' },
  { id: 'calibration', label: 'Calibration' },
];

export function TopBar({ activeView, onNavigate, onOpenNewSimulation }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6">
        <a
          href="#simulator"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('simulator');
          }}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm sm:text-lg"
        >
          forklinx
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2.5 sm:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 sm:text-sm ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNewSimulation}
            aria-label="New Simulation"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer sm:gap-1.5 sm:px-3.5 sm:py-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New Simulation</span>
          </button>
        </div>
      </div>
    </header>
  );
}
