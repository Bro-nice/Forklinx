import type { BranchMetrics, DecisionBranch, RecommendationSummary } from '../types/forkline';

interface ComparisonMatrixProps {
  branches: DecisionBranch[];
  metricsByBranch: Record<string, BranchMetrics>;
  recommendation: RecommendationSummary;
  onFocusBranch: (branch: DecisionBranch) => void;
  onCommitBranch: (branch: DecisionBranch) => void;
}

export function ComparisonMatrix({
  branches,
  metricsByBranch,
  recommendation,
  onFocusBranch,
  onCommitBranch,
}: ComparisonMatrixProps) {
  return (
    <div
      data-testid="comparison-matrix"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="obsidian-band px-5 py-4 text-white">
        <h2 className="font-display text-base font-bold text-white">
          Branch Trade-Off Matrix
        </h2>
        <p className="mt-0.5 text-xs text-slate-300">
          Side-by-side comparison recalculated from your current assumption sliders.
        </p>
      </div>

      {/* Mobile Stacked Cards (< md) */}
      <div className="divide-y divide-slate-200 md:hidden">
        {branches.map((branch) => {
          const m = metricsByBranch[branch.id];
          const isOptimal = recommendation.bestBranchId === branch.id;
          const endNode = branch.nodes.find((n) => n.horizon === '2y');
          if (!m) return null;

          const statusColor =
            m.statusLabel === 'Favorable Trajectory'
              ? 'text-emerald-700'
              : m.statusLabel === 'Elevated Exposure'
                ? 'text-rose-700'
                : 'text-amber-700';

          return (
            <div key={branch.id} className={`p-4 ${isOptimal ? 'bg-blue-50/30' : ''}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-slate-900">
                  {branch.label}
                </span>
                {isOptimal && (
                  <span className="whitespace-nowrap text-xs font-semibold text-blue-700">
                    · Optimal
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                2Y Target: {endNode?.title ?? branch.summary}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2.5 text-center font-mono text-xs tabular-nums">
                <div>
                  <div className="text-slate-600 font-sans">Viab.</div>
                  <div className="mt-0.5 font-bold text-slate-900">{m.viabilityScore}</div>
                </div>
                <div>
                  <div className="text-slate-600 font-sans">Up</div>
                  <div className="mt-0.5 font-semibold text-emerald-700">{m.upsidePotential}</div>
                </div>
                <div>
                  <div className="text-slate-600 font-sans">Risk</div>
                  <div className="mt-0.5 font-semibold text-rose-700">{m.downsideExposure}</div>
                </div>
                <div>
                  <div className="text-slate-600 font-sans">Rev.</div>
                  <div className="mt-0.5 font-semibold text-slate-800">{m.reversibilityIndex}%</div>
                </div>
              </div>
              <div className={`mt-2.5 text-xs font-semibold ${statusColor}`}>
                {m.statusLabel}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onFocusBranch(branch)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => onCommitBranch(branch)}
                  className="min-h-[44px] flex-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Commit
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop / Tablet Table (md+) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/80 text-xs font-semibold text-slate-700">
              <th className="px-4 py-3">Strategic Path</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">Viability</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">Upside</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">Downside</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">Reversibility</th>
              <th className="px-3 py-3 whitespace-nowrap">Trajectory</th>
              <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {branches.map((branch) => {
              const m = metricsByBranch[branch.id];
              const isOptimal = recommendation.bestBranchId === branch.id;
              const endNode = branch.nodes.find((n) => n.horizon === '2y');
              if (!m) return null;

              const statusColor =
                m.statusLabel === 'Favorable Trajectory'
                  ? 'text-emerald-700'
                  : m.statusLabel === 'Elevated Exposure'
                    ? 'text-rose-700'
                    : 'text-amber-700';

              return (
                <tr
                  key={branch.id}
                  className={`transition-colors hover:bg-slate-50/90 ${
                    isOptimal ? 'bg-blue-50/25' : ''
                  }`}
                >
                  <td className="px-4 py-4 align-top">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-slate-900">{branch.label}</span>
                      {isOptimal && (
                        <span className="whitespace-nowrap text-xs font-semibold text-blue-700">
                          · Optimal
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      2Y Target: {endNode?.title ?? branch.summary}
                    </div>
                  </td>
                  <td className="px-3 py-4 text-right align-top font-mono font-semibold text-slate-900 tabular-nums">
                    {m.viabilityScore}
                  </td>
                  <td className="px-3 py-4 text-right align-top font-mono text-emerald-700 tabular-nums">
                    {m.upsidePotential}
                  </td>
                  <td className="px-3 py-4 text-right align-top font-mono text-rose-700 tabular-nums">
                    {m.downsideExposure}
                  </td>
                  <td className="px-3 py-4 text-right align-top font-mono text-slate-700 tabular-nums">
                    {m.reversibilityIndex}%
                  </td>
                  <td className={`px-3 py-4 align-top text-xs font-medium whitespace-nowrap ${statusColor}`}>
                    {m.statusLabel}
                  </td>
                  <td className="px-4 py-4 text-right align-top">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onFocusBranch(branch)}
                        className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => onCommitBranch(branch)}
                        className="min-h-[36px] rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
                      >
                        Commit
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
