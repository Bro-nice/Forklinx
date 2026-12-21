import { Suspense, lazy, useEffect, useState } from 'react';
import { BrandMark } from './components/BrandMark';
import { SimulatorWorkspace } from './components/SimulatorWorkspace';
import { TopBar, type WorkspaceView } from './components/TopBar';
import { SEED_CALIBRATIONS, SEED_SCENARIOS } from './data/seedScenarios';
import {
  decodeShareBrief,
  getInitialSliderValues,
} from './simulation/engine';
import type {
  CalibrationEntry,
  ConsequenceNode,
  DecisionBranch,
  Scenario,
} from './types/forkline';

const CalibrationHub = lazy(() =>
  import('./components/CalibrationHub').then((m) => ({ default: m.CalibrationHub })),
);
const InfoPage = lazy(() =>
  import('./components/InfoPage').then((m) => ({ default: m.InfoPage })),
);
const NewSimulationModal = lazy(() =>
  import('./components/NewSimulationModal').then((m) => ({ default: m.NewSimulationModal })),
);
const RehearsalRoom = lazy(() =>
  import('./components/RehearsalRoom').then((m) => ({ default: m.RehearsalRoom })),
);
const ScenarioAtlas = lazy(() =>
  import('./components/ScenarioAtlas').then((m) => ({ default: m.ScenarioAtlas })),
);
const ShareBriefModal = lazy(() =>
  import('./components/ShareBriefModal').then((m) => ({ default: m.ShareBriefModal })),
);

const STORAGE_KEYS = {
  scenarios: 'forkline_custom_scenarios_v1',
  calibrations: 'forkline_calibrations_v1',
  sliders: 'forkline_sliders_v1',
  signals: 'forkline_signals_v1',
  activeScenarioId: 'forkline_active_scenario_v1',
};

const VIEW_SEO: Record<WorkspaceView, { title: string; description: string }> = {
  simulator: {
    title: 'forklinx — Map Second-Order Consequences Before You Commit',
    description:
      'Compare 3 divergent timelines, stress-test assumptions, run pre-mortems, and rehearse tough conversations before committing with forklinx.',
  },
  atlas: {
    title: 'Scenario Atlas — Pre-Built Decision Models | forklinx',
    description:
      'Browse high-stakes decision models across career, strategy, relocation, and tough conversations—or reopen your custom forks anytime in forklinx.',
  },
  rehearsal: {
    title: 'Rehearsal Room — Practice Tough Conversations | forklinx',
    description:
      'Practice negotiations, founder talks, and upward feedback against realistic stakeholder pushback with live coaching on clarity, leverage, and rapport.',
  },
  calibration: {
    title: 'Calibration Log — Track Decision Accuracy | forklinx',
    description:
      'Track committed decisions, monitor early warning tripwires, and compare predicted viability against real 30-day outcomes to measure forecast bias.',
  },
  about: {
    title: 'About & Contact — Independent Decision Workspace | forklinx',
    description:
      'Learn what forklinx is built for, what it deliberately excludes, and reach support directly through our contact form.',
  },
  methodology: {
    title: 'Scoring Methodology — Open Assumptions | forklinx',
    description:
      'Inspect how forklinx combines structured 3-branch scenario modeling with deterministic client-side formulas and sensitivity sliders.',
  },
  privacy: {
    title: 'Privacy Policy — Local-First & Stateless AI | forklinx',
    description:
      'Understand how forklinx keeps data local in your browser, sends prompts once to Gemini with store: false, and supports easy cleanup.',
  },
  terms: {
    title: 'Terms of Use — Decision-Support Scope | forklinx',
    description:
      'Read the terms of use for forklinx, covering decision-support scope, no guaranteed outcomes, free access, and acceptable use.',
  },
};

const VIEW_PATHS: Record<WorkspaceView, string> = {
  simulator: '/',
  atlas: '/atlas',
  rehearsal: '/rehearsal',
  calibration: '/calibration',
  about: '/about',
  methodology: '/methodology',
  privacy: '/privacy',
  terms: '/terms',
};

function pathToView(pathname: string): WorkspaceView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/atlas') return 'atlas';
  if (clean === '/rehearsal') return 'rehearsal';
  if (clean === '/calibration') return 'calibration';
  if (clean === '/about') return 'about';
  if (clean === '/methodology') return 'methodology';
  if (clean === '/privacy') return 'privacy';
  if (clean === '/terms') return 'terms';
  return 'simulator';
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>(() =>
    pathToView(window.location.pathname),
  );
  const [customScenarios, setCustomScenarios] = useState<Scenario[]>(() =>
    loadJson<Scenario[]>(STORAGE_KEYS.scenarios, []),
  );
  const [calibrations, setCalibrations] = useState<CalibrationEntry[]>(() =>
    loadJson<CalibrationEntry[]>(STORAGE_KEYS.calibrations, SEED_CALIBRATIONS),
  );
  const [slidersByScenario, setSlidersByScenario] = useState<
    Record<string, Record<string, number>>
  >(() => loadJson<Record<string, Record<string, number>>>(STORAGE_KEYS.sliders, {}));
  const [checkedSignals, setCheckedSignals] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.signals, {}),
  );
  const [activeScenarioId, setActiveScenarioId] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.activeScenarioId, SEED_SCENARIOS[0].id),
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');
  const [isNewSimOpen, setIsNewSimOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [commitNotice, setCommitNotice] = useState<string | null>(null);

  // Merge custom user scenarios + seeded curated scenarios (deduplicated by id)
  const allScenarios: Scenario[] = [
    ...customScenarios,
    ...SEED_SCENARIOS.filter((s) => !customScenarios.some((c) => c.id === s.id)),
  ];

  const activeScenario =
    allScenarios.find((s) => s.id === activeScenarioId) ?? allScenarios[0];

  const activeSliderValues = {
    ...getInitialSliderValues(activeScenario.variables),
    ...(slidersByScenario[activeScenario.id] ?? {}),
  };

  // Hydrate shared brief from URL hash or backend store on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#brief=')) {
      const payload = decodeShareBrief(hash.slice('#brief='.length));
      if (payload) {
        const sharedId = payload.scenario.id;
        setCustomScenarios((prev) => {
          const without = prev.filter((s) => s.id !== sharedId);
          return [payload.scenario, ...without];
        });
        setSlidersByScenario((prev) => ({
          ...prev,
          [sharedId]: payload.sliderValues,
        }));
        setActiveScenarioId(sharedId);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }

    fetch('/api/state')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { scenarios?: Scenario[]; calibrations?: CalibrationEntry[] } | null) => {
        if (!data) return;
        if (Array.isArray(data.scenarios) && data.scenarios.length > 0) {
          setCustomScenarios((prev) => {
            const map = new Map<string, Scenario>();
            for (const s of data.scenarios ?? []) map.set(s.id, s);
            for (const s of prev) if (!map.has(s.id)) map.set(s.id, s);
            return Array.from(map.values());
          });
        }
        if (Array.isArray(data.calibrations) && data.calibrations.length > 0) {
          setCalibrations((prev) => {
            const map = new Map<string, CalibrationEntry>();
            for (const c of prev) map.set(c.id, c);
            for (const c of data.calibrations ?? []) map.set(c.id, c);
            return Array.from(map.values());
          });
        }
      })
      .catch(() => {
        // Offline / localStorage cache remains active seamlessly
      });
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.scenarios, JSON.stringify(customScenarios));
  }, [customScenarios]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.calibrations, JSON.stringify(calibrations));
  }, [calibrations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sliders, JSON.stringify(slidersByScenario));
  }, [slidersByScenario]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.signals, JSON.stringify(checkedSignals));
  }, [checkedSignals]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activeScenarioId, JSON.stringify(activeScenarioId));
  }, [activeScenarioId]);

  // Keep per-view SEO metadata and canonical URL in sync
  useEffect(() => {
    const seo = VIEW_SEO[activeView];
    document.title = seo.title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:title"]', seo.title);
    setMeta('meta[property="og:description"]', seo.description);
    setMeta('meta[name="twitter:title"]', seo.title);
    setMeta('meta[name="twitter:description"]', seo.description);

    const canonicalUrl = `${window.location.origin}${VIEW_PATHS[activeView]}`;
    if (window.location.pathname !== VIEW_PATHS[activeView] && !window.location.hash.startsWith('#brief=')) {
      window.history.pushState({ view: activeView }, '', VIEW_PATHS[activeView]);
    }
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [activeView]);

  useEffect(() => {
    function handlePopState() {
      setActiveView(pathToView(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function handleNavigatePath(targetPath: string) {
    const [pathname, hash] = targetPath.split('#');
    const view = pathToView(pathname || '/');
    setActiveView(view);
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleSelectScenario(scenarioId: string) {
    setActiveScenarioId(scenarioId);
    const target = allScenarios.find((s) => s.id === scenarioId);
    setSelectedNodeId(target?.branches[0]?.nodes[0]?.id ?? '');
  }

  function handleChangeSlider(variableId: string, value: number) {
    setSlidersByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: {
        ...getInitialSliderValues(activeScenario.variables),
        ...(prev[activeScenario.id] ?? {}),
        [variableId]: value,
      },
    }));
  }

  function handleResetSliders() {
    setSlidersByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: getInitialSliderValues(activeScenario.variables),
    }));
  }

  function handleToggleSignal(signalKey: string) {
    setCheckedSignals((prev) => ({
      ...prev,
      [signalKey]: !prev[signalKey],
    }));
  }

  function handleCreatedScenario(scenario: Scenario) {
    setCustomScenarios((prev) => [scenario, ...prev]);
    setActiveScenarioId(scenario.id);
    setSelectedNodeId(scenario.branches[0]?.nodes[0]?.id ?? '');
    setActiveView('simulator');
  }

  function handleDeleteScenario(scenarioId: string) {
    setCustomScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
    if (activeScenarioId === scenarioId) {
      setActiveScenarioId(SEED_SCENARIOS[0].id);
      setSelectedNodeId('');
    }
    fetch(`/api/scenarios/${encodeURIComponent(scenarioId)}`, { method: 'DELETE' }).catch(
      () => {},
    );
  }

  function handleCommitBranch(branch: DecisionBranch, predictedViability: number) {
    const checkpoint = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const entry: CalibrationEntry = {
      id: `cal_${Date.now().toString(36)}`,
      scenarioId: activeScenario.id,
      scenarioTitle: activeScenario.title,
      branchId: branch.id,
      branchLabel: branch.label,
      predictedViability,
      checkpointDate: checkpoint,
      createdAt: new Date().toISOString(),
      status: 'active',
      tripwires: branch.preMortem.earlySignals.map((sig, idx) => ({
        id: `tw_${Date.now().toString(36)}_${idx}`,
        signal: sig,
        checked: Boolean(checkedSignals[`${branch.id}::${idx}`]),
      })),
    };

    setCalibrations((prev) => [entry, ...prev]);
    setCommitNotice(`Committed to "${branch.label}" for 30-day calibration.`);

    fetch('/api/calibrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {});
  }

  function handleToggleCalibrationTripwire(entryId: string, tripwireId: string) {
    let updatedEntry: CalibrationEntry | undefined;
    setCalibrations((prev) =>
      prev.map((entry) => {
        if (entry.id !== entryId) return entry;
        updatedEntry = {
          ...entry,
          tripwires: entry.tripwires.map((tw) =>
            tw.id === tripwireId ? { ...tw, checked: !tw.checked } : tw,
          ),
        };
        return updatedEntry;
      }),
    );

    if (updatedEntry) {
      fetch(`/api/calibrations/${encodeURIComponent(entryId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripwires: updatedEntry.tripwires }),
      }).catch(() => {});
    }
  }

  function handleResolveCalibration(
    entryId: string,
    actualScore: number,
    reflection: string,
  ) {
    const patch = {
      status: 'resolved' as const,
      actualOutcomeScore: actualScore,
      reflection: reflection || undefined,
    };

    setCalibrations((prev) =>
      prev.map((entry) => (entry.id === entryId ? { ...entry, ...patch } : entry)),
    );

    fetch(`/api/calibrations/${encodeURIComponent(entryId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).catch(() => {});
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2f6] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950 focus:shadow-lg focus:ring-2 focus:ring-blue-700"
      >
        Skip to main content
      </a>
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenNewSimulation={() => setIsNewSimOpen(true)}
      />

      {commitNotice && (
        <div className="border-b border-blue-800/30 bg-blue-700 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 text-xs text-white">
            <span className="font-medium">{commitNotice}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCommitNotice(null);
                  setActiveView('calibration');
                }}
                className="font-semibold text-white underline underline-offset-2 hover:text-sky-100 cursor-pointer whitespace-nowrap"
              >
                Open Calibration
              </button>
              <button
                type="button"
                onClick={() => setCommitNotice(null)}
                className="text-blue-100 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {activeView === 'simulator' && (
        <SimulatorWorkspace
          scenarios={allScenarios}
          activeScenario={activeScenario}
          sliderValues={activeSliderValues}
          selectedNodeId={selectedNodeId}
          checkedSignals={checkedSignals}
          onSelectScenario={handleSelectScenario}
          onChangeSlider={handleChangeSlider}
          onResetSliders={handleResetSliders}
          onSelectNode={(node: ConsequenceNode) => setSelectedNodeId(node.id)}
          onToggleSignal={handleToggleSignal}
          onCommitBranch={handleCommitBranch}
          onOpenShare={() => setIsShareOpen(true)}
          onStartRehearsal={() => setActiveView('rehearsal')}
          onOpenNewSimulation={() => setIsNewSimOpen(true)}
          onOpenAtlas={() => handleNavigatePath('/atlas')}
          onNavigatePath={handleNavigatePath}
        />
      )}

      <Suspense
        fallback={
          <div className="mx-auto max-w-[1440px] px-4 py-12 text-sm text-slate-600 sm:px-6 lg:px-8">
            Loading view…
          </div>
        }
      >
        <div key={activeView} className="panel-enter flex flex-1 flex-col">
          {activeView === 'atlas' && (
            <ScenarioAtlas
              scenarios={allScenarios}
              activeScenarioId={activeScenario.id}
              onSelectAndOpen={(id) => {
                handleSelectScenario(id);
                handleNavigatePath('/');
              }}
              onDeleteScenario={handleDeleteScenario}
              onOpenNewSimulation={() => setIsNewSimOpen(true)}
            />
          )}

          {activeView === 'rehearsal' && <RehearsalRoom scenario={activeScenario} />}

          {activeView === 'calibration' && (
            <CalibrationHub
              entries={calibrations}
              onToggleTripwire={handleToggleCalibrationTripwire}
              onResolveEntry={handleResolveCalibration}
              onOpenSimulator={(id) => {
                handleSelectScenario(id);
                handleNavigatePath('/');
              }}
              onGoToSimulator={() => handleNavigatePath('/')}
            />
          )}

          {(activeView === 'about' ||
            activeView === 'methodology' ||
            activeView === 'privacy' ||
            activeView === 'terms') && (
            <InfoPage section={activeView} onNavigatePath={handleNavigatePath} />
          )}
        </div>
      </Suspense>

      {isNewSimOpen && (
        <Suspense fallback={null}>
          <NewSimulationModal
            isOpen={isNewSimOpen}
            onClose={() => setIsNewSimOpen(false)}
            onCreated={handleCreatedScenario}
          />
        </Suspense>
      )}

      {isShareOpen && (
        <Suspense fallback={null}>
          <ShareBriefModal
            isOpen={isShareOpen}
            scenario={activeScenario}
            sliderValues={activeSliderValues}
            onClose={() => setIsShareOpen(false)}
          />
        </Suspense>
      )}

      <footer
        itemScope
        itemType="https://schema.org/Organization"
        className="mt-auto border-t border-white/10 bg-[#070C18] text-slate-300"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
            <div>
              <div
                itemProp="name"
                className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white"
              >
                <BrandMark className="h-6 w-6 shrink-0" />
                <span>forklinx</span>
              </div>
              <p
                itemProp="description"
                className="mt-2 max-w-sm text-xs leading-relaxed text-slate-300"
              >
                An independent second-order decision simulator helping founders, operators, and individuals rehearse high-stakes choices before committing.
              </p>
            </div>

            <div>
              <h2 className="text-xs font-semibold text-white">Workspace</h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Decision Simulator
                  </a>
                </li>
                <li>
                  <a
                    href="/atlas"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/atlas');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Scenario Atlas
                  </a>
                </li>
                <li>
                  <a
                    href="/rehearsal"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/rehearsal');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Rehearsal Room
                  </a>
                </li>
                <li>
                  <a
                    href="/calibration"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/calibration');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Calibration Log
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold text-white">Trust &amp; Support</h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/about');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    About &amp; Mission
                  </a>
                </li>
                <li>
                  <a
                    href="/methodology"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/methodology');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Scoring Methodology
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/privacy');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/terms');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Terms of Use
                  </a>
                </li>
                <li>
                  <a
                    href="/about#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigatePath('/about#contact');
                    }}
                    className="text-slate-300 hover:text-white"
                  >
                    Contact &amp; Support
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-300 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} forklinx · Independent decision workspace</span>
            <span>Decision-support estimates only — not financial, legal, HR, or medical advice.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
