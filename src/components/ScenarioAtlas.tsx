import { useState } from 'react';
import { ArrowUpRight, Compass, Plus, Search, Trash2 } from 'lucide-react';
import type { Scenario, ScenarioCategory } from '../types/forkline';
import { Reveal } from './Reveal';

interface ScenarioAtlasProps {
  scenarios: Scenario[];
  activeScenarioId: string;
  onSelectAndOpen: (scenarioId: string) => void;
  onDeleteScenario: (scenarioId: string) => void;
  onOpenNewSimulation: () => void;
}

const CATEGORIES: Array<'All' | ScenarioCategory> = [
  'All',
  'Career',
  'Strategy',
  'Conversation',
  'Relocation',
  'Personal',
];

function ScenarioArtwork({ scenario }: { scenario: Scenario }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (scenario.coverImage && !imgFailed) {
    return (
      <div className="relative h-52 w-full overflow-hidden bg-[#0B1221]">
        <img
          src={scenario.coverImage}
          alt={scenario.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070C18]/85 via-[#070C18]/20 to-transparent"
        />
        <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs font-medium text-slate-100">
          <span>{scenario.category}</span>
          <span className="font-mono tabular-nums">{scenario.horizonLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="obsidian-grid flex h-52 w-full flex-col justify-between bg-[#0B1221] p-5 text-white">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>{scenario.category}</span>
        <span className="font-mono tabular-nums">{scenario.branches.length} paths</span>
      </div>
      <div className="flex items-center gap-2.5 text-white">
        <Compass className="h-5 w-5 text-sky-400" aria-hidden="true" />
        <span className="font-display text-base font-semibold">Custom Causal Fork</span>
      </div>
    </div>
  );
}

export function ScenarioAtlas({
  scenarios,
  activeScenarioId,
  onSelectAndOpen,
  onDeleteScenario,
  onOpenNewSimulation,
}: ScenarioAtlasProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | ScenarioCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = scenarios.filter((item) => {
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.dilemma.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <main id="main-content" className="flex-1">
      {/* Full-Width Obsidian Header Band */}
      <section className="obsidian-grid bg-[#070C18] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-sky-300">Scenario library</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                Scenario Atlas: Explore &amp; Revisit High-Stakes Decision Models
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-300">
                Inspect pre-built forks across career, strategy, relocation, and tough conversations—or reopen any scenario you have simulated to adjust assumptions as facts change.
              </p>
              <p className="mt-2 text-xs text-slate-300">
                No account required · Saved locally in your browser &amp; workspace · Delete custom forks anytime.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="atlas-search" className="sr-only">
                  Search scenarios
                </label>
                <input
                  id="atlas-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dilemmas..."
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-white/10 py-2 pl-9 pr-3 text-base text-white placeholder:text-slate-300 focus:border-sky-400 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-sky-400/30 sm:w-60 sm:text-sm"
                />
              </div>

              <button
                type="button"
                onClick={onOpenNewSimulation}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-white px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-100 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Simulate a Decision</span>
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter scenarios by category"
            className="mt-7 flex flex-wrap items-center gap-2 border-t border-white/15 pt-5"
          >
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[44px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        {filtered.length === 0 ? (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="font-display text-xl font-bold text-slate-900">
              No matching decision models
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Clear your search filter or generate a brand-new causal simulation tailored to your current dilemma.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('All');
                  setQuery('');
                }}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-800 hover:border-slate-500 cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onOpenNewSimulation}
                className="min-h-[44px] rounded-lg bg-slate-950 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Simulate a Decision
              </button>
            </div>
          </section>
        ) : (
          <div
            className={`grid grid-cols-1 gap-6 md:grid-cols-2 ${
              filtered.length > 4 ? 'xl:grid-cols-3' : ''
            }`}
          >
            {filtered.map((scenario, idx) => {
              const isActive = scenario.id === activeScenarioId;
              return (
                <Reveal
                  key={scenario.id}
                  delayMs={Math.min(idx, 5) * 45}
                  offsetY={10}
                  durationMs={360}
                >
                  <article
                    className={`group flex h-full flex-col justify-between overflow-hidden rounded-xl border bg-white transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(7,12,24,0.22)] ${
                      isActive ? 'border-[#034255] ring-1 ring-[#034255]' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                  <div>
                    <ScenarioArtwork scenario={scenario} />
                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="font-mono tabular-nums">
                          {scenario.branches.length} branches
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {scenario.stakeholders.length}{' '}
                          {scenario.stakeholders.length === 1 ? 'stakeholder' : 'stakeholders'}
                        </span>
                        {isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-blue-700">Active</span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-2 font-display text-xl font-bold leading-snug text-slate-900">
                        {scenario.title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {scenario.dilemma}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
                    <button
                      type="button"
                      onClick={() => onSelectAndOpen(scenario.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-950 hover:text-blue-700 cursor-pointer"
                    >
                      <span>Open in Simulator</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {!scenario.isSeeded && (
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(scenario.id)}
                        aria-label={`Delete ${scenario.title}`}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
