import { AlertTriangle, CheckSquare, ShieldCheck, Square } from 'lucide-react';
import type { BranchMetrics, DecisionBranch } from '../types/forkline';

interface PreMortemPanelProps {
  branches: DecisionBranch[];
  metricsByBranch: Record<string, BranchMetrics>;
  checkedSignals: Record<string, boolean>;
  onToggleSignal: (signalKey: string) => void;
  onCommitBranch: (branch: DecisionBranch) => void;
}

export function PreMortemPanel({
  branches,
  metricsByBranch,
  checkedSignals,
  onToggleSignal,
  onCommitBranch,
}: PreMortemPanelProps) {
  return (
    <div data-testid="premortem-panel" className="space-y-4">
      <div className="obsidian-band rounded-xl p-5 text-white">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Adversarial Pre-Mortem Audit
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Assume each path failed 12 months from today. Inspect what broke first and lock in observable tripwires.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {branches.map((branch) => {
          const metrics = metricsByBranch[branch.id];
          return (
            <section
              key={branch.id}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-600">{branch.stance}</div>
                    <h3 className="mt-0.5 font-display text-base font-bold leading-snug text-slate-900">
                      {branch.label}
                    </h3>
                  </div>
                  {metrics && (
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm font-semibold text-rose-700 tabular-nums">
                        {metrics.downsideExposure}%
                      </div>
                      <div className="text-xs text-slate-600">Exposure</div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Primary Failure Mode</span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-snug text-slate-900">
                    {branch.preMortem.failureHeadline}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {branch.preMortem.rootCause}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Early Warning Tripwires (Next 14–45 Days)
                  </div>
                  <ul className="mt-2 space-y-2">
                    {branch.preMortem.earlySignals.map((signal, idx) => {
                      const signalKey = `${branch.id}::${idx}`;
                      const checked = Boolean(checkedSignals[signalKey]);
                      return (
                        <li key={signalKey}>
                          <button
                            type="button"
                            onClick={() => onToggleSignal(signalKey)}
                            aria-pressed={checked}
                            className={`flex w-full items-start gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                              checked
                                ? 'border-amber-300 bg-amber-50/60 text-slate-900'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500"
                                aria-hidden="true"
                              />
                            )}
                            <span>{signal}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Reversibility &amp; Exit Plan</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {branch.preMortem.exitPlan}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onCommitBranch(branch)}
                className="mt-5 min-h-[44px] w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
              >
                Commit to {branch.label}
              </button>
            </section>
          );
        })}
      </div>
    </div>
  );
}
