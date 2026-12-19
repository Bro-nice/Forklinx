import { useEffect, useState } from 'react';
import { CalibrationHub } from './components/CalibrationHub';
import { NewSimulationModal } from './components/NewSimulationModal';
import { RehearsalRoom } from './components/RehearsalRoom';
import { ScenarioAtlas } from './components/ScenarioAtlas';
import { ShareBriefModal } from './components/ShareBriefModal';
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

const STORAGE_KEYS = {
  scenarios: 'forkline_custom_scenarios_v1',
  calibrations: 'forkline_calibrations_v1',
  sliders: 'forkline_sliders_v1',
  signals: 'forkline_signals_v1',
  activeScenarioId: 'forkline_active_scenario_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('simulator');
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenNewSimulation={() => setIsNewSimOpen(true)}
      />

      {commitNotice && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 text-xs">
            <span className="font-medium text-blue-900">{commitNotice}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCommitNotice(null);
                  setActiveView('calibration');
                }}
                className="font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
              >
                Open Calibration
              </button>
              <button
                type="button"
                onClick={() => setCommitNotice(null)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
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
        />
      )}

      {activeView === 'atlas' && (
        <ScenarioAtlas
          scenarios={allScenarios}
          activeScenarioId={activeScenario.id}
          onSelectAndOpen={(id) => {
            handleSelectScenario(id);
            setActiveView('simulator');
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
            setActiveView('simulator');
          }}
        />
      )}

      <NewSimulationModal
        isOpen={isNewSimOpen}
        onClose={() => setIsNewSimOpen(false)}
        onCreated={handleCreatedScenario}
      />

      <ShareBriefModal
        isOpen={isShareOpen}
        scenario={activeScenario}
        sliderValues={activeSliderValues}
        onClose={() => setIsShareOpen(false)}
      />
    </div>
  );
}
