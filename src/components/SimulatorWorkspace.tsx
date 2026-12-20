import { useState } from 'react';
import {
  ArrowDown,
  BookmarkCheck,
  Compass,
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
import type { TrustSection } from './TrustModal';
import { CausalCanvas } from './CausalCanvas';
import { ComparisonMatrix } from './ComparisonMatrix';
import { NodeInspector } from './NodeInspector';
import { PreMortemPanel } from './PreMortemPanel';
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
  onOpenTrustSection: (section: TrustSection) => void;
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
  onOpenTrustSection,
}: SimulatorWorkspaceProps) {
  const [mode, setMode] = useState<SimulatorMode>('graph');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { metricsByBranch, orderedMetrics, recommendation } = recalculateSimulation(
    activeScenario,
    sliderValues,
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

        {/* Measured multi-stop scrim guaranteeing AA/AAA contrast on all headlines and actions */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070C18]/95 via-[#070C18]/80 to-[#070C18]/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070C18] via-transparent to-[#070C18]/45"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 pb-12 pt-14 sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-16 lg:pt-24">
          <div className="max-w-3xl">
            <p className="text-sm font-medium tracking-[0.01em] text-sky-300">
              Decision simulator for founders, operators, and career changers
            </p>

            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[58px] [text-wrap:balance]">
              Stress-test big decisions before you commit.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              forklinx helps founders, operators, and career changers spot blind spots early: describe any dilemma in plain English to map three divergent timelines across 30 days, 6 months, and 2 years—with pre-mortems and stakeholder rehearsal.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onOpenNewSimulation}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-black/25 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070C18] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Simulate My Decision</span>
              </button>

              <a
                href="#how-it-works"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:border-white/60 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
              >
                <span>Learn How It Works</span>
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenAtlas}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 px-3 text-sm font-medium text-slate-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg sm:ml-1 cursor-pointer"
              >
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Explore Example Scenarios</span>
              </button>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-slate-300">
              Worried about building a complex model? Just type your situation in plain English—no spreadsheets, formulas, account, or credit card required.
            </p>
          </div>

          {/* Clean 3-column editorial capability strip anchored along the hero floor */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-white/15 pt-7 md:grid-cols-3 md:gap-8">
            <div>
              <div className="font-display text-base font-semibold text-white">
                01. Three Divergent Timelines
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Compare a bold leap, a staged reversible test, and the status quo across 30 days, 6 months, and 2 years.
              </p>
            </div>
            <div>
              <div className="font-display text-base font-semibold text-white">
                02. Failure Pre-Mortems
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Surface what breaks first, define early warning tripwires, and stress-test outcomes with live assumption sliders.
              </p>
            </div>
            <div>
              <div className="font-display text-base font-semibold text-white">
                03. Stakeholder Rehearsal
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Practice the tough conversation against realistic pushback with live coaching on clarity, leverage, and rapport.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Light Analytical Console Workspace */}
      <div
        id="live-simulator"
        className="mx-auto max-w-[1440px] scroll-mt-16 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-500 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Brief</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onCommitBranch(optimalBranch, optimalMetrics?.viabilityScore ?? 65)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Commit to Leading Path</span>
            </button>
          </div>
        </div>

        {/* Dilemma Summary & Leading Path Readout Band */}
        <section className="mb-6 grid grid-cols-1 gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-center">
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
            <div className="mt-1 flex items-baseline gap-2 font-mono text-xs text-blue-700 tabular-nums">
              <span className="text-xl font-semibold text-blue-700">
                {optimalMetrics?.viabilityScore ?? 0}/100
              </span>
              {recommendation.marginPoints > 0 && (
                <span>+{recommendation.marginPoints} pts ahead</span>
              )}
            </div>
          </div>
        </section>

        {/* Main Split Console: Left Controls + Center Canvas + Right Inspector */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[276px_minmax(0,1fr)] xl:grid-cols-[272px_minmax(0,1fr)_336px]">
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
                className="mt-2 min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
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
                        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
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
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'compare'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  Path Comparison
                </button>
              </div>

              <div className="text-xs text-slate-600">
                Primary driver:{' '}
                <span className="font-semibold text-slate-900">
                  {recommendation.primaryDriverLabel}
                </span>
              </div>
            </div>

            {mode === 'graph' && (
              <CausalCanvas
                dilemmaTitle={activeScenario.title}
                branches={activeScenario.branches}
                metricsByBranch={metricsByBranch}
                recommendation={recommendation}
                selectedNodeId={activeNode?.id ?? ''}
                onSelectNode={onSelectNode}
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

          {/* Right Node Inspector */}
          {activeNode && activeBranch && (
            <div className="lg:col-span-2 xl:col-span-1">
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

      {/* Mid-Page Action Banner */}
      <section
        aria-label="Start your own simulation"
        className="border-t border-white/10 bg-[#0B1221] text-white"
      >
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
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
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1221] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Simulate My Decision</span>
            </button>
            <button
              type="button"
              onClick={onOpenAtlas}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-medium text-white transition-colors hover:border-white/55 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap cursor-pointer"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Browse 4 Examples</span>
            </button>
          </div>
        </div>
      </section>

      {/* Honest Trust, Privacy & Methodology Band */}
      <section
        id="how-it-works"
        aria-label="How forklinx works and trust commitments"
        className="scroll-mt-16 border-t border-slate-300/80 bg-white"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-700">
                Local-first storage · Stateless AI calls · No account required
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                How forklinx works—and why you can verify every assumption
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onOpenTrustSection('methodology')}
                className="text-slate-900 underline underline-offset-4 hover:text-blue-700 cursor-pointer"
              >
                Read Methodology
              </button>
              <button
                type="button"
                onClick={() => onOpenTrustSection('privacy')}
                className="text-slate-900 underline underline-offset-4 hover:text-blue-700 cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenTrustSection('contact')}
                className="text-slate-900 underline underline-offset-4 hover:text-blue-700 cursor-pointer"
              >
                Contact Support
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                01. No Account or Card Wall
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Every simulator tool, pre-built fork, and calibration log works immediately with zero sign-up or hidden subscription billing.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                02. Local-First Data Storage
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Your forks save locally in your browser and workspace. Rehearsal transcripts clear on refresh, and AI calls run with <span className="font-mono">store: false</span>.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                03. Transparent Scoring Math
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Adjusting sliders runs deterministic weighted formulas directly in your browser—every viability shift ties back to your assumptions.
              </p>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                04. Real Scenarios, Zero Fake Proof
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Instead of invented user counts or badges, forklinx ships 4 complete interactive archetypes you can stress-test yourself right now.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
