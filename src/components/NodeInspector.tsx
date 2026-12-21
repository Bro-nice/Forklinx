import { ExternalLink, GitBranch, Lock, MessageSquare, RotateCcw, X } from 'lucide-react';
import type {
  BranchMetrics,
  ConsequenceNode,
  DecisionBranch,
  GroundedSource,
  Reversibility,
} from '../types/forkline';

interface NodeInspectorProps {
  branch: DecisionBranch;
  node: ConsequenceNode;
  metrics?: BranchMetrics;
  sources?: GroundedSource[];
  onStartRehearsal: () => void;
  onClose?: () => void;
}

const HORIZON_NAMES: Record<string, string> = {
  '30d': '30-Day Horizon',
  '6m': '6-Month Horizon',
  '2y': '2-Year Horizon',
};

const REVERSIBILITY_DESCRIPTION: Record<
  Reversibility,
  { label: string; detail: string; darkToneClass: string; Icon: typeof RotateCcw }
> = {
  reversible: {
    label: 'Reversible Choice',
    detail: 'Can be unwound with minimal sunk cost or reputation drag.',
    darkToneClass: 'text-emerald-300',
    Icon: RotateCcw,
  },
  partial: {
    label: 'Partial Lock-In',
    detail: 'Reversing later is possible, but carries switching friction.',
    darkToneClass: 'text-amber-300',
    Icon: GitBranch,
  },
  irreversible: {
    label: 'One-Way Door',
    detail: 'Hard to reverse once crossed; verify early signals first.',
    darkToneClass: 'text-rose-300',
    Icon: Lock,
  },
};

function ImpactBar({ label, value, invertRisk = false }: { label: string; value: number; invertRisk?: boolean }) {
  const normalized = Math.min(100, Math.round((Math.abs(value) / 28) * 100));
  const isPositive = invertRisk ? value <= 0 : value >= 0;
  const sign = value > 0 ? `+${value}` : `${value}`;

  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span
          className={`font-mono font-semibold tabular-nums ${
            isPositive ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {sign}
        </span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full w-full origin-left rounded-full transition-transform duration-200 ease-out ${
            isPositive ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
          style={{ transform: `scaleX(${Math.max(0.08, normalized / 100)})` }}
        />
      </div>
    </div>
  );
}

export function NodeInspector({
  branch,
  node,
  metrics,
  sources,
  onStartRehearsal,
  onClose,
}: NodeInspectorProps) {
  const liveProb = metrics?.nodeProbabilities[node.id] ?? node.baseProbability;
  const probDelta = liveProb - node.baseProbability;
  const revInfo = REVERSIBILITY_DESCRIPTION[node.reversibility];
  const RevIcon = revInfo.Icon;

  return (
    <aside
      aria-label="Consequence node inspector"
      data-testid="node-inspector"
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      {/* Dramatic Obsidian-Teal Header Readout */}
      <div className="obsidian-band p-5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
            <span className="truncate">{branch.label}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{HORIZON_NAMES[node.horizon] ?? node.horizon}</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close node inspector"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <h2 className="mt-2 font-display text-xl font-bold leading-snug text-white">
          {node.title}
        </h2>

        <div className="mt-4 flex items-end justify-between border-t border-white/15 pt-4">
          <div>
            <div className="text-xs text-slate-300">Adjusted Likelihood</div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
              <RevIcon className={`h-3.5 w-3.5 ${revInfo.darkToneClass}`} aria-hidden="true" />
              <span className={revInfo.darkToneClass}>{revInfo.label}</span>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono text-4xl font-bold leading-none text-white tabular-nums">
              {liveProb}
              <span className="text-lg font-medium text-slate-400">%</span>
            </div>
            {probDelta !== 0 && (
              <div
                className={`mt-1 font-mono text-xs tabular-nums ${
                  probDelta > 0 ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                {probDelta > 0 ? `+${probDelta}%` : `${probDelta}%`} vs baseline
              </div>
            )}
          </div>
        </div>
      </div>

      {/* White Analytical Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">First-Order Consequence</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{node.summary}</p>
          </div>

          <div className="border-y border-slate-200 py-4">
            <h3 className="text-xs font-semibold text-slate-900">Second-Order Ripple Effect</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{node.secondOrderEffect}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900">Trigger Condition</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{node.triggerCondition}</p>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold text-slate-900">Trajectory Impact Profile</h3>
            <ImpactBar label="Strategic Upside" value={node.impacts.upsideDelta} />
            <ImpactBar label="Downside Exposure" value={node.impacts.riskDelta} invertRisk />
            <ImpactBar label="Future Optionality" value={node.impacts.leverageDelta} />
            <ImpactBar label="Energy & Focus" value={node.impacts.energyDelta} />
          </div>

          {sources && sources.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold text-slate-900">Grounded Real-World References</h3>
              <ul className="mt-2 space-y-1.5">
                {sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate max-w-[260px]">{src.title || src.url}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="mb-3 text-xs text-slate-600">{revInfo.detail}</p>
          <button
            type="button"
            onClick={onStartRehearsal}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Rehearse Stakeholder Conversation</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
