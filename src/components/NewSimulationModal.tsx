import { useEffect, useState } from 'react';
import { Globe, Loader2, X } from 'lucide-react';
import type { Scenario, ScenarioCategory } from '../types/forkline';

interface NewSimulationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (scenario: Scenario) => void;
}

const CATEGORIES: ScenarioCategory[] = [
  'Career',
  'Strategy',
  'Conversation',
  'Relocation',
  'Personal',
];

const QUICK_PROMPTS = [
  {
    label: 'Raise freelance rates by 40%',
    category: 'Strategy' as ScenarioCategory,
    dilemma:
      'Raise my consulting retainer rates by 40% across my 3 largest clients before Q1 renewals, risking 1-2 churns in exchange for reclaiming 15 hours/week to launch a productized service.',
    context: '6 months savings buffer; current clients depend on my weekly sprint handoffs.',
  },
  {
    label: 'Pause degree for startup',
    category: 'Career' as ScenarioCategory,
    dilemma:
      'Take a 1-year leave of absence from my Master’s program to join an AI health-tech team that just raised $1.2M pre-seed.',
    context: 'Tuition scholarship pauses cleanly for 12 months; parents are cautious about leaving academia.',
  },
  {
    label: 'Give blunt upward feedback',
    category: 'Conversation' as ScenarioCategory,
    dilemma:
      'Tell my director directly that our last-minute scope changes are burning out the core engineering squad and delaying Q2 reliability work.',
    context: 'Performance review cycle is in 5 weeks; director values speed and dislikes surprises.',
  },
];

export function NewSimulationModal({ isOpen, onClose, onCreated }: NewSimulationModalProps) {
  const [dilemma, setDilemma] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [category, setCategory] = useState<ScenarioCategory>('Career');
  const [horizonLabel, setHorizonLabel] = useState('24 Months');
  const [useSearchGrounding, setUseSearchGrounding] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = dilemma.trim();
    if (trimmed.length < 12) {
      setError('Describe your dilemma in at least 12 characters so causal branches can be modeled.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dilemma: trimmed,
          contextNotes: contextNotes.trim(),
          category,
          horizonLabel,
          useSearchGrounding,
        }),
      });

      const data = (await response.json()) as { scenario?: Scenario; error?: string };
      if (!response.ok || !data.scenario) {
        throw new Error(data.error || 'Simulation failed to generate.');
      }

      onCreated(data.scenario);
      setDilemma('');
      setContextNotes('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not complete simulation. Please retry.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-sim-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2
              id="new-sim-title"
              className="font-display text-xl font-semibold text-slate-900"
            >
              Simulate a New Decision Fork
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Describe any real choice, transition, or tough conversation to generate 3 divergent paths (30d / 6m / 2y), failure pre-mortems, tripwires, and 2 stakeholders ready for live rehearsal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulation modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          <div className="text-xs font-medium text-slate-500">Quick Example Dilemmas</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setDilemma(item.dilemma);
                  setContextNotes(item.context);
                  setCategory(item.category);
                  setError(null);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="dilemma-input"
              className="block text-xs font-semibold text-slate-900"
            >
              What decision or fork are you facing?
            </label>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Do not paste passwords or IDs. Your text is sent once to Gemini (<span className="font-mono">store: false</span>) to build the paths; results stay in your browser&apos;s <span className="font-mono">localStorage</span>.
            </p>
            <textarea
              id="dilemma-input"
              rows={3}
              value={dilemma}
              onChange={(e) => setDilemma(e.target.value)}
              placeholder="e.g. Should I leave my full-time job to launch a hardware prototype with 9 months of savings?"
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="context-input"
              className="block text-xs font-semibold text-slate-900"
            >
              Constraints, numbers, or people involved (optional)
            </label>
            <input
              id="context-input"
              type="text"
              value={contextNotes}
              onChange={(e) => setContextNotes(e.target.value)}
              placeholder="e.g. 12 months savings, 2 dependent family members, 10-day deadline"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="category-select"
                className="block text-xs font-semibold text-slate-900"
              >
                Domain
              </label>
              <select
                id="category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ScenarioCategory)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none sm:text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="horizon-select"
                className="block text-xs font-semibold text-slate-900"
              >
                Simulation Horizon
              </label>
              <select
                id="horizon-select"
                value={horizonLabel}
                onChange={(e) => setHorizonLabel(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none sm:text-sm"
              >
                <option value="12 Months">12 Months</option>
                <option value="24 Months">24 Months</option>
                <option value="36 Months">36 Months</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={useSearchGrounding}
              onChange={(e) => setUseSearchGrounding(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-blue-700"
            />
            <span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                <Globe className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                Ground assumptions with real-world web benchmarks
              </span>
              <span className="mt-0.5 block text-slate-500">
                Pulls live market context and verifiable source citations when available.
              </span>
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-snug text-slate-600">
              No account required. Uncheck web grounding above to skip search queries. AI outputs are structured estimates, not guaranteed predictions.
            </p>
            <div className="flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-slate-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{isSubmitting ? 'Running Simulation...' : 'Run Simulation'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
