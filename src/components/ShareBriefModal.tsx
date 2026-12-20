import { useState } from 'react';
import { Check, Copy, Link2, X } from 'lucide-react';
import { encodeShareBrief, recalculateSimulation } from '../simulation/engine';
import type { Scenario } from '../types/forkline';

interface ShareBriefModalProps {
  isOpen: boolean;
  scenario: Scenario;
  sliderValues: Record<string, number>;
  onClose: () => void;
}

export function ShareBriefModal({
  isOpen,
  scenario,
  sliderValues,
  onClose,
}: ShareBriefModalProps) {
  const [copiedType, setCopiedType] = useState<'link' | 'brief' | null>(null);

  if (!isOpen) return null;

  const { orderedMetrics, recommendation } = recalculateSimulation(scenario, sliderValues);
  const encoded = encodeShareBrief(scenario, sliderValues);
  const shareUrl = `${window.location.origin}/#brief=${encoded}`;

  const markdownBrief = [
    `# forklinx Brief: ${scenario.title}`,
    `**Dilemma:** ${scenario.dilemma}`,
    `**Leading Path:** ${recommendation.bestBranchLabel} (+${recommendation.marginPoints} pts margin)`,
    '',
    '## Assumptions',
    ...scenario.variables.map(
      (v) => `- ${v.label}: ${sliderValues[v.id] ?? v.defaultValue} ${v.unit}`,
    ),
    '',
    '## Branch Summary',
    ...orderedMetrics.map(
      (m) =>
        `- **${m.label}** — Viability ${m.viabilityScore}/100 | Upside ${m.upsidePotential} | Downside ${m.downsideExposure} | Reversibility ${m.reversibilityIndex}%`,
    ),
  ].join('\n');

  async function copyText(text: string, type: 'link' | 'brief') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-brief-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="share-brief-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Share Decision Brief
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Send a live snapshot of your causal graph and slider assumptions so a co-founder, mentor, or partner can test-drive the same fork. Links embed the snapshot directly in the URL—only share with people you trust.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Interactive Snapshot Link
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Shareable forklinx link"
                className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => void copyText(shareUrl, 'link')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer whitespace-nowrap"
              >
                {copiedType === 'link' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Portable Decision Brief (Markdown)
              </span>
              <button
                type="button"
                onClick={() => void copyText(markdownBrief, 'brief')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {copiedType === 'brief' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied Brief</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700">
              {markdownBrief}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
