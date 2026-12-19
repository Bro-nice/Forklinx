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
      className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Branch Trade-Off Matrix
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Side-by-side comparison recalculated from your current assumption sliders.
        </p>
      </div>

      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
            <th className="px-5 py-3">Strategic Path</th>
            <th className="px-4 py-3 text-right">Viability</th>
            <th className="px-4 py-3 text-right">Upside</th>
            <th className="px-4 py-3 text-right">Downside</th>
            <th className="px-4 py-3 text-right">Reversibility</th>
            <th className="px-4 py-3">Trajectory</th>
            <th className="px-5 py-3 text-right">Action</th>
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
                <td className="px-5 py-4 align-top">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{branch.label}</span>
                    {isOptimal && (
                      <span className="text-xs font-semibold text-blue-700">· Optimal</span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    2Y Target: {endNode?.title ?? branch.summary}
                  </div>
                </td>
                <td className="px-4 py-4 text-right align-top font-mono font-semibold text-slate-900 tabular-nums">
                  {m.viabilityScore}
                </td>
                <td className="px-4 py-4 text-right align-top font-mono text-emerald-700 tabular-nums">
                  {m.upsidePotential}
                </td>
                <td className="px-4 py-4 text-right align-top font-mono text-rose-700 tabular-nums">
                  {m.downsideExposure}
                </td>
                <td className="px-4 py-4 text-right align-top font-mono text-slate-700 tabular-nums">
                  {m.reversibilityIndex}%
                </td>
                <td className={`px-4 py-4 align-top text-xs font-medium ${statusColor}`}>
                  {m.statusLabel}
                </td>
                <td className="px-5 py-4 text-right align-top">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusBranch(branch)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onCommitBranch(branch)}
                      className="rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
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
  );
}
