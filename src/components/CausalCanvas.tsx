import { memo } from 'react';
import { ArrowRight, GitBranch, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import type {
  BranchMetrics,
  ConsequenceNode,
  DecisionBranch,
  HorizonId,
  RecommendationSummary,
  Reversibility,
} from '../types/forkline';
import { Reveal } from './Reveal';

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
  { label: string; textClass: string; topBorderClass: string; Icon: typeof RotateCcw }
> = {
  reversible: {
    label: 'Reversible',
    textClass: 'text-emerald-700',
    topBorderClass: 'border-t-emerald-600',
    Icon: RotateCcw,
  },
  partial: {
    label: 'Partial Lock-in',
    textClass: 'text-amber-700',
    topBorderClass: 'border-t-amber-500',
    Icon: GitBranch,
  },
  irreversible: {
    label: 'One-Way Door',
    textClass: 'text-rose-700',
    topBorderClass: 'border-t-rose-600',
    Icon: Lock,
  },
};

export const CausalCanvas = memo(function CausalCanvas({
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
      className="cartographic-grid relative overflow-x-auto rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(7,12,24,0.04)]"
    >
      <div className="min-w-[660px]">
        {/* Column Horizon Header */}
        <div className="mb-4 grid grid-cols-[164px_repeat(3,minmax(0,1fr))] items-end gap-4 border-b border-slate-200 pb-3.5">
          <div>
            <div className="text-xs font-medium text-slate-600">Decision Origin</div>
            <div className="mt-0.5 line-clamp-1 font-display text-sm font-bold text-slate-900">
              {dilemmaTitle}
            </div>
          </div>
          {HORIZONS.map((horizon) => (
            <div key={horizon.id} className="px-0.5">
              <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {horizon.label}
              </div>
              <div className="mt-0.5 truncate text-xs text-slate-600">{horizon.sublabel}</div>
            </div>
          ))}
        </div>

        {/* Branch Rows with staggered discovery */}
        <div className="space-y-4">
          {branches.map((branch, branchIdx) => {
            const metrics = metricsByBranch[branch.id];
            const isRecommended = recommendation.bestBranchId === branch.id;

            return (
              <Reveal
                key={branch.id}
                delayMs={branchIdx * 50}
                offsetY={10}
                durationMs={360}
              >
                <div
                  data-testid={`branch-row-${branch.id}`}
                  className={`relative grid grid-cols-[164px_repeat(3,minmax(0,1fr))] items-stretch gap-4 rounded-xl border p-3.5 transition-colors duration-200 ${
                    isRecommended
                      ? 'border-[#034255]/35 bg-[#eef7f9]/65'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  {/* Branch Origin Column */}
                  <div className="flex flex-col justify-between pr-1">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                        <span className="font-medium">{branch.stance}</span>
                        {isRecommended && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#034255]">Leading</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold leading-snug text-slate-900">
                        {branch.label}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                        {branch.summary}
                      </p>
                    </div>

                    {metrics && (
                      <div className="mt-4 flex items-baseline justify-between border-t border-slate-200/80 pt-2.5">
                        <span className="text-xs font-medium text-slate-600">Viability</span>
                        <span
                          data-testid={`viability-${branch.id}`}
                          className={`font-mono text-xl font-bold tabular-nums ${
                            isRecommended ? 'text-[#034255]' : 'text-slate-900'
                          }`}
                        >
                          {metrics.viabilityScore}
                          <span className="ml-0.5 text-xs font-normal text-slate-500">/100</span>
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
                          className="rounded-lg border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-600"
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
                            className="pointer-events-none absolute -left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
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
                          className={`group flex w-full flex-col justify-between rounded-lg border border-t-2 p-3.5 text-left cursor-pointer transition-[transform,border-color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#034255] ${
                            revMeta.topBorderClass
                          } ${
                            isSelected
                              ? 'border-x-[#034255] border-b-[#034255] bg-white shadow-[0_8px_24px_-12px_rgba(3,66,85,0.35)] ring-1 ring-[#034255]'
                              : 'border-x-slate-200 border-b-slate-200 bg-white hover:-translate-y-0.5 hover:border-x-slate-400 hover:border-b-slate-400 hover:shadow-[0_6px_18px_-10px_rgba(7,12,24,0.18)]'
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
                                className="font-mono text-base font-bold text-slate-900 tabular-nums"
                              >
                                {liveProb}%
                              </span>
                            </div>

                            <div className="mt-2 font-display text-sm font-bold leading-snug text-slate-900 transition-colors duration-150 group-hover:text-[#034255]">
                              {node.title}
                            </div>

                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {node.summary}
                            </p>
                          </div>

                          <div className="mt-3 border-t border-slate-100 pt-2 text-xs leading-snug text-slate-600">
                            {node.tone === 'critical' && (
                              <span className="mr-1 inline-flex items-center gap-0.5 font-semibold text-rose-700">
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
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
});
