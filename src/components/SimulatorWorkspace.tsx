import { useState } from 'react';
import { BookmarkCheck, RotateCcw, Share2, SlidersHorizontal } from 'lucide-react';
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
}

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
}: SimulatorWorkspaceProps) {
  const [mode, setMode] = useState<SimulatorMode>('graph');

  const { metricsByBranch, orderedMetrics, recommendation } = recalculateSimulation(
    activeScenario,
    sliderValues,
  );

  // Locate selected node or fall back cleanly to first node of recommended branch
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
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Top Dilemma & Action Strip */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{activeScenario.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeScenario.horizonLabel} Horizon</span>
              <span aria-hidden="true">·</span>
              <span>{activeScenario.branches.length} Divergent Branches</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-blue-700">
                Leading Path: {recommendation.bestBranchLabel}
                {recommendation.marginPoints > 0 ? ` (+${recommendation.marginPoints} pts)` : ''}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px] [text-wrap:balance]">
              {activeScenario.title}
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {activeScenario.dilemma}
            </p>
            {activeScenario.contextNotes && (
              <p className="mt-1.5 text-xs text-slate-500">
                Constraints: {activeScenario.contextNotes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Brief</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onCommitBranch(optimalBranch, optimalMetrics?.viabilityScore ?? 65)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
            >
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Commit to Leading Path</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Split Console: Left Controls + Center Canvas + Right Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[268px_minmax(0,1fr)] xl:grid-cols-[264px_minmax(0,1fr)_316px]">
        {/* Left Control & Sensitivity Column */}
        <aside
          aria-label="Simulation assumptions and scenario selector"
          className="space-y-5"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4">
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
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <h2 className="text-xs font-semibold text-slate-900">
                  Sensitivity Assumptions
                </h2>
              </div>
              <button
                type="button"
                onClick={onResetSliders}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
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
                        className="font-mono text-xs font-semibold text-blue-700 tabular-nums"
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
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                      <span>
                        {variable.min} {variable.unit}
                      </span>
                      <span>
                        {variable.max} {variable.unit}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500">
                      {variable.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live Branch Ranking Strip */}
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold text-slate-900">
              Live Trajectory Ranking
            </h2>
            <div className="mt-3 space-y-2.5">
              {[...orderedMetrics]
                .sort((a, b) => b.viabilityScore - a.viabilityScore)
                .map((m) => {
                  const isTop = m.branchId === recommendation.bestBranchId;
                  return (
                    <div
                      key={m.branchId}
                      className={`rounded-lg border p-3 ${
                        isTop
                          ? 'border-blue-700/40 bg-blue-50/40'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {m.label}
                        </span>
                        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {m.viabilityScore}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums">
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
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'graph'}
                onClick={() => setMode('graph')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'graph'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Causal Graph
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'premortem'}
                onClick={() => setMode('premortem')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'premortem'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pre-Mortem &amp; Tripwires
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'compare'}
                onClick={() => setMode('compare')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'compare'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Path Comparison
              </button>
            </div>

            <div className="text-xs text-slate-500">
              Primary driver:{' '}
              <span className="font-medium text-slate-800">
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
    </main>
  );
}
