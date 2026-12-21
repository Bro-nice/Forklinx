import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  BookmarkCheck,
  Compass,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { recalculateSimulation } from '../simulation/engine';
import type {
  ConsequenceNode,
  DecisionBranch,
  Scenario,
} from '../types/forkline';
import { CausalCanvas } from './CausalCanvas';
import { ComparisonMatrix } from './ComparisonMatrix';
import { NodeInspector } from './NodeInspector';
import { PreMortemPanel } from './PreMortemPanel';
import { Reveal } from './Reveal';
import heroDecisionAtrium from '../assets/images/hero_decision_atrium_1797790080404.jpg';

type SimulatorMode = 'graph' | 'premortem' | 'compare';

interface SimulatorWorkspaceProps {
  scenarios: Scenario[];
  activeScenario: Scenario;
  sliderValues: Record<string, number>;
  selectedNodeId: string;
  checkedSignals: Record<string, boolean>;
  onSelectScenario: (scenarioId: string) => void;
  onChangeSlider: (variableId: string, value: number) => void;
  onResetSliders: () => void;
  onSelectNode: (node: ConsequenceNode) => void;
  onToggleSignal: (signalKey: string) => void;
  onCommitBranch: (branch: DecisionBranch, predictedViability: number) => void;
  onOpenShare: () => void;
  onStartRehearsal: () => void;
  onOpenNewSimulation: () => void;
  onOpenAtlas: () => void;
  onNavigatePath: (path: string) => void;
}

const SHORT_SCENARIO_LABELS: Record<string, string> = {
  seed_robotics_leap: 'Seed Startup vs. Staff Role',
  seed_b2b_pivot: 'B2C Sunset vs. Enterprise',
  seed_cofounder_reset: 'Co-Founder Equity Reset',
  seed_coastal_relocation: 'Lisbon Relocation Test',
};

function getDropdownLabel(scenario: Scenario): string {
  if (SHORT_SCENARIO_LABELS[scenario.id]) return SHORT_SCENARIO_LABELS[scenario.id];
  if (scenario.title.length <= 36) return scenario.title;
  return `${scenario.title.slice(0, 33).trimEnd()}…`;
}

const HERO_IMAGE = heroDecisionAtrium;

export function SimulatorWorkspace({
  scenarios,
  activeScenario,
  sliderValues,
  selectedNodeId,
  checkedSignals,
  onSelectScenario,
  onChangeSlider,
  onResetSliders,
  onSelectNode,
  onToggleSignal,
  onCommitBranch,
  onOpenShare,
  onStartRehearsal,
  onOpenNewSimulation,
  onOpenAtlas,
  onNavigatePath,
}: SimulatorWorkspaceProps) {
  const [mode, setMode] = useState<SimulatorMode>('graph');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDrawerOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const { metricsByBranch, orderedMetrics, recommendation } = useMemo(
    () => recalculateSimulation(activeScenario, sliderValues),
    [activeScenario, sliderValues],
  );

  let activeBranch: DecisionBranch =
    activeScenario.branches.find((b) =>
      b.nodes.some((n) => n.id === selectedNodeId),
    ) ?? activeScenario.branches[0];

  let activeNode: ConsequenceNode =
    activeBranch?.nodes.find((n) => n.id === selectedNodeId) ??
    activeBranch?.nodes[0];

  if (!activeNode && activeScenario.branches[0]?.nodes[0]) {
    activeBranch = activeScenario.branches[0];
    activeNode = activeScenario.branches[0].nodes[0];
  }

  const optimalBranch =
    activeScenario.branches.find((b) => b.id === recommendation.bestBranchId) ??
    activeScenario.branches[0];
  const optimalMetrics = metricsByBranch[optimalBranch.id];

  return (
    <main id="main-content" className="flex-1">
      {/* Full-Bleed Obsidian Architectural Hero Stage */}
      <section
        aria-label="About forklinx"
        className="relative overflow-hidden bg-[#070C18] text-white"
      >
        {/* Background architectural three-corridor photography + fallback */}
        {!heroImgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Three diverging sunlit architectural corridors representing alternative decision timelines"
            referrerPolicy="no-referrer"
            fetchPriority="high"
            decoding="async"
            onError={() => setHeroImgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        ) : (
          <div
            aria-hidden="true"
            className="obsidian-grid pointer-events-none absolute inset-0"
          />
        )}

        {/* Single composite scrim guaranteeing AA/AAA contrast with zero extra GPU fill cost */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(7,12,24,0.96)_0%,rgba(7,12,24,0.82)_55%,rgba(6,40,54,0.48)_100%)]"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 pb-12 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-16 lg:pt-24">
          <div className="max-w-3xl">
            <Reveal immediate delayMs={0} offsetY={8} durationMs={320}>
              <p className="text-sm font-medium tracking-[0.01em] text-teal-300">
                For founders, operators, and career changers
              </p>
            </Reveal>

            <Reveal immediate delayMs={45} offsetY={10} durationMs={360}>
              <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[60px] [text-wrap:balance]">
                Stress-test big decisions before you commit.
              </h1>
            </Reveal>

            <Reveal immediate delayMs={90} offsetY={8} durationMs={360}>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                Type any tough choice in plain English. See three modeled paths—bold leap, staged test, and status quo—plus what breaks first and a practice room for the hard conversation.
              </p>
            </Reveal>

            <Reveal immediate delayMs={135} offsetY={8} durationMs={340}>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={onOpenNewSimulation}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 shadow-md shadow-black/25 transition-colors duration-150 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070C18] whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Simulate a Decision</span>
                </button>

                <a
                  href="#live-simulator"
                  className="group inline-flex min-h-[48px] items-center justify-center gap-1.5 px-4 text-sm font-medium text-slate-200 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 rounded-lg"
                >
                  <span>Explore live example</span>
                  <ArrowDown
                    className="h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </Reveal>

            <Reveal immediate delayMs={175} offsetY={6} durationMs={320}>
              <p className="mt-5 text-xs leading-relaxed text-slate-300">
                Free. No account. No credit card. Prompts are sent once to Gemini (<span className="font-mono">store: false</span>) and saved only in your browser.
              </p>
            </Reveal>
          </div>

          {/* Clean 3-column editorial capability strip anchored along the hero floor */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-white/15 pt-7 md:grid-cols-3 md:gap-8">
            <Reveal immediate delayMs={210} offsetY={8} durationMs={360}>
              <div>
                <div className="font-display text-base font-semibold text-white">
                  01. Three Divergent Timelines
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Compare a bold leap, a staged reversible test, and the status quo across 30 days, 6 months, and 2 years.
                </p>
              </div>
            </Reveal>
            <Reveal immediate delayMs={255} offsetY={8} durationMs={360}>
              <div>
                <div className="font-display text-base font-semibold text-white">
                  02. Failure Pre-Mortems
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Surface what breaks first, define early warning tripwires, and stress-test outcomes with live assumption sliders.
                </p>
              </div>
            </Reveal>
            <Reveal immediate delayMs={300} offsetY={8} durationMs={360}>
              <div>
                <div className="font-display text-base font-semibold text-white">
                  03. Stakeholder Rehearsal
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Practice the tough conversation against realistic pushback with live coaching on clarity, leverage, and rapport.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Light Analytical Console Workspace */}
      <div
        id="live-simulator"
        className="mx-auto max-w-[1440px] scroll-mt-16 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <Reveal offsetY={16} durationMs={680}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-600">
                {activeScenario.isSeeded ? 'Live example workspace' : 'Your simulated fork'}
                {' · '}
                {activeScenario.category}
                {' · '}
                {activeScenario.horizonLabel} horizon
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                {activeScenario.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenShare}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors duration-150 hover:border-[#034255] hover:text-[#034255] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034255] whitespace-nowrap cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share Brief</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onCommitBranch(optimalBranch, optimalMetrics?.viabilityScore ?? 65)
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:bg-[#034255] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034255] focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
              >
                <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Commit to Leading Path</span>
              </button>
            </div>
          </div>
        </Reveal>

        {/* Dilemma Summary & Leading Path Readout Band */}
        <Reveal delayMs={80} offsetY={16} durationMs={700}>
          <section className="mb-6 grid grid-cols-1 gap-5 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(7,12,24,0.04)] sm:p-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
            <div>
              <p className="text-base leading-relaxed text-slate-700">
                {activeScenario.dilemma}
              </p>
              {activeScenario.contextNotes && (
                <p className="mt-2 text-xs text-slate-600">
                  Constraints: {activeScenario.contextNotes}
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <div className="text-xs font-medium text-slate-600">Currently leading path</div>
              <div className="mt-1 font-display text-lg font-bold leading-snug text-slate-900">
                {recommendation.bestBranchLabel}
              </div>
              <div className="mt-1 flex items-baseline gap-2 font-mono text-xs text-[#034255] tabular-nums">
                <span className="text-xl font-semibold text-[#034255]">
                  {optimalMetrics?.viabilityScore ?? 0}/100
                </span>
                {recommendation.marginPoints > 0 && (
                  <span>+{recommendation.marginPoints} pts ahead</span>
                )}
              </div>
            </div>
          </section>
        </Reveal>

        {/* Main Split Console: Full-width 2-column on laptops (<=1535px), 3-column on 2xl */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[264px_minmax(0,1fr)_336px]">
          {/* Left Control & Sensitivity Column */}
          <aside
            aria-label="Simulation assumptions and scenario selector"
            className="space-y-5"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <label
                htmlFor="scenario-switcher"
                className="block text-xs font-semibold text-slate-900"
              >
                Active Decision Fork
              </label>
              <select
                id="scenario-switcher"
                value={activeScenario.id}
                onChange={(e) => onSelectScenario(e.target.value)}
                className="mt-2 min-h-[44px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-base font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-xs"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {getDropdownLabel(s)}
                  </option>
                ))}
              </select>
            </div>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                  <h3 className="text-xs font-semibold text-slate-900">
                    Sensitivity Assumptions
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onResetSliders}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="mt-4 space-y-5">
                {activeScenario.variables.map((variable) => {
                  const value = sliderValues[variable.id] ?? variable.defaultValue;
                  const inputId = `slider-${variable.id}`;
                  return (
                    <div key={variable.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <label
                          htmlFor={inputId}
                          className="text-xs font-semibold text-slate-800"
                        >
                          {variable.label}
                        </label>
                        <span
                          data-testid={`slider-value-${variable.id}`}
                          className="font-mono text-sm font-semibold text-blue-700 tabular-nums"
                        >
                          {value} {variable.unit}
                        </span>
                      </div>
                      <input
                        id={inputId}
                        type="range"
                        min={variable.min}
                        max={variable.max}
                        step={variable.step}
                        value={value}
                        onChange={(e) =>
                          onChangeSlider(variable.id, Number(e.target.value))
                        }
                        className="fork-slider mt-2 w-full cursor-pointer"
                      />
                      <div className="mt-1 flex justify-between font-mono text-xs text-slate-600 tabular-nums">
                        <span>
                          {variable.min} {variable.unit}
                        </span>
                        <span>
                          {variable.max} {variable.unit}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {variable.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Live Branch Ranking Strip */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-xs font-semibold text-slate-900">
                Live Trajectory Ranking
              </h3>
              <div className="mt-3 divide-y divide-slate-200">
                {[...orderedMetrics]
                  .sort((a, b) => b.viabilityScore - a.viabilityScore)
                  .map((m, idx) => {
                    const isTop = m.branchId === recommendation.bestBranchId;
                    return (
                      <div
                        key={m.branchId}
                        className={`py-3 first:pt-1 last:pb-0 ${isTop ? 'text-slate-950' : 'text-slate-700'}`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-semibold">
                            {idx + 1}. {m.label}
                          </span>
                          <span
                            className={`font-mono text-base font-semibold tabular-nums ${
                              isTop ? 'text-blue-700' : 'text-slate-900'
                            }`}
                          >
                            {m.viabilityScore}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between font-mono text-xs text-slate-600 tabular-nums">
                          <span>Up {m.upsidePotential}</span>
                          <span>Risk {m.downsideExposure}</span>
                          <span>Rev {m.reversibilityIndex}%</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          </aside>

          {/* Center Interactive Stage */}
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Simulation analysis views"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'graph'}
                  onClick={() => setMode('graph')}
                  className={`min-h-[44px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'graph'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  Causal Graph
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'premortem'}
                  onClick={() => setMode('premortem')}
                  className={`min-h-[44px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'premortem'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  Pre-Mortem &amp; Tripwires
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'compare'}
                  onClick={() => setMode('compare')}
                  className={`min-h-[44px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'compare'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  Path Comparison
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-xs text-slate-600">
                  Primary driver:{' '}
                  <span className="font-semibold text-slate-900">
                    {recommendation.primaryDriverLabel}
                  </span>
                </div>
                {activeNode && (
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:border-blue-700 hover:text-blue-700 cursor-pointer 2xl:hidden"
                  >
                    <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect Node</span>
                  </button>
                )}
              </div>
            </div>

            <div key={mode} className="panel-enter">
              {mode === 'graph' && (
                <CausalCanvas
                  dilemmaTitle={activeScenario.title}
                  branches={activeScenario.branches}
                  metricsByBranch={metricsByBranch}
                  recommendation={recommendation}
                  selectedNodeId={activeNode?.id ?? ''}
                  onSelectNode={(node) => {
                    onSelectNode(node);
                    if (window.innerWidth < 1536) {
                      setDrawerOpen(true);
                    }
                  }}
                />
              )}

              {mode === 'premortem' && (
                <PreMortemPanel
                  branches={activeScenario.branches}
                  metricsByBranch={metricsByBranch}
                  checkedSignals={checkedSignals}
                  onToggleSignal={onToggleSignal}
                  onCommitBranch={(branch) =>
                    onCommitBranch(
                      branch,
                      metricsByBranch[branch.id]?.viabilityScore ?? 65,
                    )
                  }
                />
              )}

              {mode === 'compare' && (
                <ComparisonMatrix
                  branches={activeScenario.branches}
                  metricsByBranch={metricsByBranch}
                  recommendation={recommendation}
                  onFocusBranch={(branch) => {
                    if (branch.nodes[0]) {
                      onSelectNode(branch.nodes[0]);
                    }
                    setMode('graph');
                  }}
                  onCommitBranch={(branch) =>
                    onCommitBranch(
                      branch,
                      metricsByBranch[branch.id]?.viabilityScore ?? 65,
                    )
                  }
                />
              )}
            </div>
          </div>

          {/* Right Node Inspector docked on 2xl (≥1536px) only so 1280px laptops never clip */}
          {activeNode && activeBranch && (
            <div className="hidden 2xl:block">
              <NodeInspector
                branch={activeBranch}
                node={activeNode}
                metrics={metricsByBranch[activeBranch.id]}
                sources={activeScenario.sources}
                onStartRehearsal={onStartRehearsal}
              />
            </div>
          )}
        </div>
      </div>

      {/* On-Demand Slide-Over Node Inspector Drawer (< 2xl) */}
      {drawerOpen && activeNode && activeBranch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Node detail inspector"
          className="fixed inset-0 z-40 flex justify-end bg-[#070C18]/70 2xl:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-4 shadow-2xl">
            <NodeInspector
              branch={activeBranch}
              node={activeNode}
              metrics={metricsByBranch[activeBranch.id]}
              sources={activeScenario.sources}
              onStartRehearsal={() => {
                setDrawerOpen(false);
                onStartRehearsal();
              }}
              onClose={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mid-Page Action Banner */}
      <section
        aria-label="Start your own simulation"
        className="obsidian-band border-t border-white/10 text-white"
      >
        <Reveal offsetY={10} durationMs={380}>
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                Ready to map your own decision?
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-300">
                Describe a real fork you are facing and get three divergent timelines, failure tripwires, and a stakeholder rehearsal room in seconds.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center shrink-0">
              <button
                type="button"
                onClick={onOpenNewSimulation}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition-[transform,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070C18] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Simulate a Decision</span>
              </button>
              <button
                type="button"
                onClick={onOpenAtlas}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-medium text-white transition-colors duration-150 hover:border-white/55 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 whitespace-nowrap cursor-pointer"
              >
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Browse 4 Examples</span>
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Honest Trust, Privacy & Methodology Band */}
      <section
        id="how-it-works"
        aria-label="How forklinx works and trust commitments"
        className="scroll-mt-16 border-t border-slate-300/80 bg-white"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
          <Reveal offsetY={10} durationMs={360}>
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-[#034255]">
                  Built for plain-English decisions · No spreadsheets or accounting integrations
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                  How forklinx works—and why you can verify every assumption
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <a
                  href="/methodology"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/methodology');
                  }}
                  className="text-slate-900 underline underline-offset-4 hover:text-[#034255]"
                >
                  Read Methodology
                </a>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/privacy');
                  }}
                  className="text-slate-900 underline underline-offset-4 hover:text-[#034255]"
                >
                  Privacy Policy
                </a>
                <a
                  href="/about#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath('/about#contact');
                  }}
                  className="text-slate-900 underline underline-offset-4 hover:text-[#034255]"
                >
                  Contact Support
                </a>
              </div>
            </div>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <Reveal delayMs={0} offsetY={10} durationMs={360}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  01. Free &amp; Open Access
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Currently 100% free with no account, ads, subscription, or credit card required. Every simulator tool, pre-built fork, and calibration log works immediately.
                </p>
              </div>
            </Reveal>
            <Reveal delayMs={45} offsetY={10} durationMs={360}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  02. Zero-Setup Plain English
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Unlike finance-only dashboards requiring accounting feeds or spreadsheets, describe any career, startup, or personal dilemma in plain English and model it in seconds.
                </p>
              </div>
            </Reveal>
            <Reveal delayMs={90} offsetY={10} durationMs={360}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  03. Local-First &amp; Stateless AI
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Forks save locally in your browser and workspace. Rehearsal transcripts clear on refresh, and prompts are sent once to Gemini with <span className="font-mono">store: false</span>.
                </p>
              </div>
            </Reveal>
            <Reveal delayMs={135} offsetY={10} durationMs={360}>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  04. Open Sliders &amp; Calibration
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Every likelihood score is driven by deterministic formulas you control—move runway, conversion odds, or pace to watch viability update live, then log real outcomes.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delayMs={60} offsetY={10} durationMs={380}>
            <div className="mt-10 border-t border-slate-200 pt-8">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Common Questions
              </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <details className="group rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>Is my dilemma kept private?</span>
                  <span className="text-slate-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Your prompt is sent once to the Gemini API with <span className="font-mono">store: false</span> to generate your paths. Saved forks live in your browser&apos;s local storage, and rehearsal transcripts clear when you refresh.
                </p>
              </details>

              <details className="group rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>How much does forklinx cost?</span>
                  <span className="text-slate-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  forklinx is currently 100% free with no account, subscription, ads, or credit card required. You can open any pre-built scenario or simulate your own choice right away.
                </p>
              </details>

              <details className="group rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>Are the scores and forecasts guaranteed?</span>
                  <span className="text-slate-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  No. Scores are structured decision-support estimates driven by your assumption sliders—not financial, legal, HR, or medical advice. Always verify critical facts before acting.
                </p>
              </details>

              <details className="group rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>Who runs forklinx and how do I reach support?</span>
                  <span className="text-slate-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  forklinx is an independent decision-simulation workspace. Visit{' '}
                  <a
                    href="/about#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath('/about#contact');
                    }}
                    className="font-medium text-blue-700 underline underline-offset-2"
                  >
                    About &amp; Contact
                  </a>{' '}
                  to send bug reports, feedback, or data cleanup notes directly.
                </p>
              </details>
            </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
