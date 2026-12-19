import { useState } from 'react';
import { ArrowUpRight, Compass, Plus, Search, Trash2 } from 'lucide-react';
import type { Scenario, ScenarioCategory } from '../types/forkline';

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
      <img
        src={scenario.coverImage}
        alt={scenario.title}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-44 w-full object-cover"
      />
    );
  }

  return (
    <div className="cartographic-grid flex h-44 w-full flex-col justify-between border-b border-slate-200 bg-slate-100 p-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{scenario.category}</span>
        <span className="font-mono tabular-nums">{scenario.branches.length} paths</span>
      </div>
      <div className="flex items-center gap-2 text-slate-700">
        <Compass className="h-5 w-5 text-blue-700" aria-hidden="true" />
        <span className="font-display text-sm font-semibold">Custom Causal Fork</span>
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
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
              Scenario Atlas
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Explore curated high-stakes decision models or revisit your own simulated forks.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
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
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={onOpenNewSimulation}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Custom Fork</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter scenarios by category"
          className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-4"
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
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No matching decision models
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Clear your search filter or generate a brand-new causal simulation tailored to your current dilemma.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All');
                setQuery('');
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onOpenNewSimulation}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              New Simulation
            </button>
          </div>
        </section>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 md:grid-cols-2 ${
            filtered.length > 4 ? 'xl:grid-cols-3' : ''
          }`}
        >
          {filtered.map((scenario) => {
            const isActive = scenario.id === activeScenarioId;
            return (
              <article
                key={scenario.id}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white transition-colors ${
                  isActive ? 'border-blue-700' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <ScenarioArtwork scenario={scenario} />
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{scenario.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{scenario.horizonLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {scenario.branches.length} branches
                      </span>
                      {isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-blue-700">Active</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900">
                      {scenario.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {scenario.dilemma}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => onSelectAndOpen(scenario.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <span>Open in Simulator</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {!scenario.isSeeded && (
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(scenario.id)}
                      aria-label={`Delete ${scenario.title}`}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
