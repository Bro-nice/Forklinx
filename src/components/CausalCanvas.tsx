import { ArrowRight, GitBranch, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import type {
  BranchMetrics,
  ConsequenceNode,
  DecisionBranch,
  HorizonId,
  RecommendationSummary,
  Reversibility,
} from '../types/forkline';

interface CausalCanvasProps {
  dilemmaTitle: string;
  branches: DecisionBranch[];
  metricsByBranch: Record<string, BranchMetrics>;
  recommendation: RecommendationSummary;
  selectedNodeId: string;
  onSelectNode: (node: ConsequenceNode) => void;
}

const HORIZONS: Array<{ id: HorizonId; label: string; sublabel: string }> = [
  { id: '30d', label: '30 Days', sublabel: 'First-order impact' },
  { id: '6m', label: '6 Months', sublabel: 'Compounding lock-in' },
  { id: '2y', label: '2 Years', sublabel: 'Long-term trajectory' },
];

const REVERSIBILITY_META: Record<
  Reversibility,
  { label: string; textClass: string; Icon: typeof RotateCcw }
> = {
  reversible: { label: 'Reversible', textClass: 'text-emerald-700', Icon: RotateCcw },
  partial: { label: 'Partial Lock-in', textClass: 'text-amber-700', Icon: GitBranch },
  irreversible: { label: 'One-Way Door', textClass: 'text-rose-700', Icon: Lock },
};

export function CausalCanvas({
  dilemmaTitle,
  branches,
  metricsByBranch,
  recommendation,
  selectedNodeId,
  onSelectNode,
}: CausalCanvasProps) {
  return (
    <div
      data-testid="causal-canvas"
      className="cartographic-grid relative overflow-x-auto rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="min-w-[660px]">
        {/* Column Horizon Header */}
        <div className="mb-4 grid grid-cols-[152px_repeat(3,minmax(0,1fr))] items-end gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="text-xs font-medium text-slate-500">Decision Origin</div>
            <div className="mt-0.5 line-clamp-1 text-sm font-semibold text-slate-900">
              {dilemmaTitle}
            </div>
          </div>
          {HORIZONS.map((horizon) => (
            <div key={horizon.id} className="px-0.5">
              <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {horizon.label}
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-500">{horizon.sublabel}</div>
            </div>
          ))}
        </div>

        {/* Branch Rows */}
        <div className="space-y-4">
          {branches.map((branch) => {
            const metrics = metricsByBranch[branch.id];
            const isRecommended = recommendation.bestBranchId === branch.id;

            return (
              <div
                key={branch.id}
                data-testid={`branch-row-${branch.id}`}
                className={`relative grid grid-cols-[152px_repeat(3,minmax(0,1fr))] items-stretch gap-3 rounded-xl border p-3 transition-colors ${
                  isRecommended
                    ? 'border-blue-700/40 bg-blue-50/35'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                {/* Branch Origin Column */}
                <div className="flex flex-col justify-between pr-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <span>{branch.stance}</span>
                      {isRecommended && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-blue-700">Optimal</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-sm font-semibold leading-snug text-slate-900">
                      {branch.label}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      {branch.summary}
                    </p>
                  </div>

                  {metrics && (
                    <div className="mt-3 flex items-baseline justify-between border-t border-slate-200/80 pt-2.5">
                      <span className="text-xs text-slate-500">Viability</span>
                      <span
                        data-testid={`viability-${branch.id}`}
                        className={`font-mono text-base font-semibold tabular-nums ${
                          isRecommended ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {metrics.viabilityScore}
                        <span className="ml-0.5 text-xs font-normal text-slate-400">/100</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Consequence Nodes across 3 Horizons */}
                {HORIZONS.map((horizon, hIdx) => {
                  const node = branch.nodes.find((n) => n.horizon === horizon.id);
                  if (!node) {
                    return (
                      <div
                        key={horizon.id}
                        className="rounded-lg border border-dashed border-slate-200 bg-white/60 p-3 text-xs text-slate-400"
                      >
                        No milestone mapped
                      </div>
                    );
                  }

                  const isSelected = selectedNodeId === node.id;
                  const liveProb = metrics?.nodeProbabilities[node.id] ?? node.baseProbability;
                  const revMeta = REVERSIBILITY_META[node.reversibility];
                  const RevIcon = revMeta.Icon;

                  return (
                    <div key={node.id} className="relative flex items-stretch">
                      {hIdx > 0 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-3.5 top-1/2 -translate-y-1/2 text-slate-300"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectNode(node)}
                        data-testid={`node-${node.id}`}
                        aria-pressed={isSelected}
                        aria-label={`${branch.label} ${horizon.label}: ${node.title}, ${liveProb}% probability`}
                        className={`group flex w-full flex-col justify-between rounded-lg border p-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                          isSelected
                            ? 'border-blue-700 bg-white ring-1 ring-blue-700 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-slate-400'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${revMeta.textClass}`}
                            >
                              <RevIcon className="h-3 w-3" aria-hidden="true" />
                              <span>{revMeta.label}</span>
                            </span>
                            <span
                              data-testid={`prob-${node.id}`}
                              className="font-mono font-semibold text-slate-900 tabular-nums"
                            >
                              {liveProb}%
                            </span>
                          </div>

                          <div className="mt-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-blue-700 transition-colors">
                            {node.title}
                          </div>

                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {node.summary}
                          </p>
                        </div>

                        <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">
                          {node.tone === 'critical' && (
                            <span className="mr-1 inline-flex items-center gap-0.5 font-medium text-rose-700">
                              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                              Risk ripple:
                            </span>
                          )}
                          <span className="line-clamp-2">{node.secondOrderEffect}</span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
