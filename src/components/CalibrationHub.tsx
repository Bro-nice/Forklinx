import { useState } from 'react';
import { CheckSquare, Square, Target } from 'lucide-react';
import { computeCalibrationStats } from '../simulation/engine';
import type { CalibrationEntry } from '../types/forkline';
import { Reveal } from './Reveal';

interface CalibrationHubProps {
  entries: CalibrationEntry[];
  onToggleTripwire: (entryId: string, tripwireId: string) => void;
  onResolveEntry: (entryId: string, actualScore: number, reflection: string) => void;
  onOpenSimulator: (scenarioId: string) => void;
  onGoToSimulator: () => void;
}

export function CalibrationHub({
  entries,
  onToggleTripwire,
  onResolveEntry,
  onOpenSimulator,
  onGoToSimulator,
}: CalibrationHubProps) {
  const stats = computeCalibrationStats(entries);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [scoreInput, setScoreInput] = useState<number>(70);
  const [reflectionInput, setReflectionInput] = useState<string>('');

  const resolvedEntries = entries.filter(
    (e) => e.status === 'resolved' && typeof e.actualOutcomeScore === 'number',
  );

  return (
    <main id="main-content" className="flex-1">
      <section className="obsidian-grid bg-[#070C18] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-sky-300">Outcome tracking</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
              Decision Calibration: Compare Predictions Against Real Outcomes
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              For operators and decision-makers tracking judgment over time: log real 30-day outcomes, check early warning tripwires, and spot optimism or caution bias in your forecasts.
            </p>
            <p className="mt-2 text-xs text-slate-300">
              Calibration logs stay private to your browser &amp; workspace · No external sharing or public leaderboard.
            </p>
          </div>

          {/* 4-Column Executive KPI Strip */}
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/15 pt-7 lg:grid-cols-4">
            <Reveal immediate delayMs={0} offsetY={8} durationMs={320}>
              <div>
                <div className="text-xs text-slate-300">Committed Forks</div>
                <div className="mt-1.5 font-mono text-3xl font-bold text-white tabular-nums">
                  {stats.totalCommitted}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  Paths saved from Simulator
                </div>
              </div>
            </Reveal>
            <Reveal immediate delayMs={45} offsetY={8} durationMs={320}>
              <div>
                <div className="text-xs text-slate-300">Resolved Checkpoints</div>
                <div className="mt-1.5 font-mono text-3xl font-bold text-white tabular-nums">
                  {stats.resolvedCount}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  Decisions scored with real outcomes
                </div>
              </div>
            </Reveal>
            <Reveal immediate delayMs={90} offsetY={8} durationMs={320}>
              <div>
                <div className="text-xs text-slate-300">Tripwire Monitoring</div>
                <div className="mt-1.5 font-mono text-3xl font-bold text-teal-300 tabular-nums">
                  {stats.tripwireCheckRate}%
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  Early warning signals checked
                </div>
              </div>
            </Reveal>
            <Reveal immediate delayMs={135} offsetY={8} durationMs={320}>
              <div>
                <div className="text-xs text-slate-300">Prediction Bias</div>
                <div className="mt-1.5 font-mono text-3xl font-bold text-white tabular-nums">
                  {stats.optimismBias === null
                    ? 'Pending'
                    : stats.optimismBias > 0
                      ? `+${stats.optimismBias} pts`
                      : `${stats.optimismBias} pts`}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {stats.optimismBias === null
                    ? 'Resolve 1 checkpoint to measure'
                    : stats.optimismBias > 4
                      ? 'Slightly optimistic vs reality'
                      : stats.optimismBias < -4
                        ? 'Slightly conservative vs reality'
                        : 'Well calibrated'}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left: Committed Decisions List */}
        <section aria-label="Committed decisions" className="space-y-4">
          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Target className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
                No committed paths yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                Commit to a branch inside the Simulator to lock in your predicted score and monitor early warning tripwires over time.
              </p>
              <button
                type="button"
                onClick={onGoToSimulator}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
              >
                Open Simulator to Commit a Path
              </button>
            </div>
          ) : (
            entries.map((entry) => {
              const isResolving = resolvingId === entry.id;
              return (
                <article
                  key={entry.id}
                  data-testid={`calibration-entry-${entry.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>
                          {entry.status === 'resolved' ? 'Resolved Outcome' : 'Active Checkpoint'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Target {entry.checkpointDate}
                        </span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-semibold text-slate-900">
                        {entry.branchLabel}
                      </h2>
                      <button
                        type="button"
                        onClick={() => onOpenSimulator(entry.scenarioId)}
                        className="mt-0.5 text-left text-xs text-blue-700 hover:underline cursor-pointer"
                      >
                        {entry.scenarioTitle}
                      </button>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <div className="text-right">
                        <div className="text-xs text-slate-600">Predicted</div>
                        <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                          {entry.predictedViability}
                        </div>
                      </div>
                      {typeof entry.actualOutcomeScore === 'number' && (
                        <div className="text-right">
                          <div className="text-xs text-slate-600">Actual</div>
                          <div className="font-mono text-lg font-semibold text-blue-700 tabular-nums">
                            {entry.actualOutcomeScore}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {entry.tripwires.length > 0 && (
                    <div className="mt-4">
                      <div className="text-xs font-semibold text-slate-900">
                        Early Warning Tripwires
                      </div>
                      <ul className="mt-2 space-y-1.5">
                        {entry.tripwires.map((tw) => (
                          <li key={tw.id}>
                            <button
                              type="button"
                              onClick={() => onToggleTripwire(entry.id, tw.id)}
                              aria-pressed={tw.checked}
                              className="flex w-full items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left text-xs text-slate-700 hover:border-slate-300 cursor-pointer"
                            >
                              {tw.checked ? (
                                <CheckSquare
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Square
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{tw.signal}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {entry.reflection && (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Outcome Reflection: </span>
                      {entry.reflection}
                    </div>
                  )}

                  {entry.status === 'active' && !isResolving && (
                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setResolvingId(entry.id);
                          setScoreInput(entry.predictedViability);
                          setReflectionInput('');
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:border-blue-700 hover:text-blue-700 cursor-pointer"
                      >
                        Record Real Outcome
                      </button>
                    </div>
                  )}

                  {isResolving && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onResolveEntry(entry.id, scoreInput, reflectionInput.trim());
                        setResolvingId(null);
                      }}
                      className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor={`actual-score-${entry.id}`}
                          className="font-semibold text-slate-900"
                        >
                          How did this decision actually perform?
                        </label>
                        <span className="font-mono font-semibold text-blue-700 tabular-nums">
                          {scoreInput}/100
                        </span>
                      </div>
                      <input
                        id={`actual-score-${entry.id}`}
                        type="range"
                        min={5}
                        max={100}
                        value={scoreInput}
                        onChange={(e) => setScoreInput(Number(e.target.value))}
                        className="h-1.5 w-full cursor-pointer accent-blue-700"
                      />
                      <div>
                        <label
                          htmlFor={`reflection-${entry.id}`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          What surprised you compared to the simulation?
                        </label>
                        <textarea
                          id={`reflection-${entry.id}`}
                          rows={2}
                          value={reflectionInput}
                          onChange={(e) => setReflectionInput(e.target.value)}
                          placeholder="e.g. Timeline slipped by 3 weeks, but the exit clause protected downside..."
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none sm:text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setResolvingId(null)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                          Save Outcome
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </section>

        {/* Right: SVG Predicted vs Actual Calibration Plot */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Predicted vs. Reality Curve
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Points on the diagonal line indicate exact foresight calibration. Above the line means reality exceeded your model.
          </p>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <svg
              viewBox="0 0 280 226"
              className="w-full"
              role="img"
              aria-label="Predicted viability versus actual outcome calibration scatter chart"
            >
              {/* Y-Axis Label */}
              <text
                x={12}
                y={106}
                textAnchor="middle"
                transform="rotate(-90 12 106)"
                className="fill-slate-700 text-[10px] font-medium"
              >
                Actual Outcome (0–100)
              </text>

              {/* Grid lines */}
              {[0, 25, 50, 75, 100].map((val) => {
                const x = 48 + (val / 100) * 208;
                const y = 188 - (val / 100) * 164;
                return (
                  <g key={val}>
                    <line
                      x1={x}
                      y1={24}
                      x2={x}
                      y2={188}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <line
                      x1={48}
                      y1={y}
                      x2={256}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={42}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-600 font-mono text-[10px]"
                    >
                      {val}
                    </text>
                    <text
                      x={x}
                      y={202}
                      textAnchor="middle"
                      className="fill-slate-600 font-mono text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Perfect calibration diagonal */}
              <line
                x1={48}
                y1={188}
                x2={256}
                y2={24}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />

              {/* Data points */}
              {resolvedEntries.map((item) => {
                const cx = 48 + (item.predictedViability / 100) * 208;
                const cy = 188 - (((item.actualOutcomeScore ?? 50) / 100) * 164);
                return (
                  <g key={item.id}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill="#1D4ED8"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              <text
                x={152}
                y={220}
                textAnchor="middle"
                className="fill-slate-700 text-[10px] font-medium"
              >
                Predicted Viability (0–100)
              </text>
            </svg>
          </div>
        </aside>
        </div>
      </div>
    </main>
  );
}
