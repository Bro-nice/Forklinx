import { useState } from 'react';
import { Eye, EyeOff, Lightbulb, RotateCcw, Send, UserCheck } from 'lucide-react';
import type { RehearsalTurn, Scenario, StakeholderPersona, TacticalCoaching } from '../types/forkline';

interface RehearsalRoomProps {
  scenario: Scenario;
}

function MetricGauge({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600">{label}</span>
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          {value}/100
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full w-full origin-left rounded-full transition-transform duration-200 ease-out ${
            value >= 75 ? 'bg-emerald-600' : value >= 50 ? 'bg-[#034255]' : 'bg-amber-600'
          }`}
          style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, value / 100))})` }}
        />
      </div>
    </div>
  );
}

export function RehearsalRoom({ scenario }: RehearsalRoomProps) {
  const stakeholders = scenario.stakeholders;
  const [selectedStakeholderId, setSelectedStakeholderId] = useState<string>(
    stakeholders[0]?.id ?? '',
  );
  const [revealAgenda, setRevealAgenda] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeStakeholder: StakeholderPersona =
    stakeholders.find((s) => s.id === selectedStakeholderId) ?? stakeholders[0];

  const [transcriptsByKey, setTranscriptsByKey] = useState<
    Record<string, RehearsalTurn[]>
  >({});

  const threadKey = `${scenario.id}::${activeStakeholder?.id ?? 'default'}`;
  const turns: RehearsalTurn[] = transcriptsByKey[threadKey] ?? [
    {
      id: 'opening',
      role: 'stakeholder',
      text: activeStakeholder.openingLine,
      emotionalState: 'Expectant',
      timestamp: new Date().toISOString(),
    },
  ];

  const latestCoaching: TacticalCoaching | undefined = [...turns]
    .reverse()
    .find((t) => t.coaching)?.coaching;

  const suggestedOpeners = [
    `I appreciate your perspective. Here is the specific milestone guard I'm proposing so neither of us takes blind downside.`,
    `Before locking anything in, what is the single risk in the next 60 days that worries you most?`,
    `Let's walk through a 45-day reversible checkpoint so we can test this with real evidence.`,
  ];

  async function handleSend(messageText?: string) {
    const text = (messageText ?? draft).trim();
    if (!text || isSending || !activeStakeholder) return;

    setErrorMsg(null);
    const userTurn: RehearsalTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    const nextTurns = [...turns, userTurn];
    setTranscriptsByKey((prev) => ({ ...prev, [threadKey]: nextTurns }));
    if (!messageText) setDraft('');
    setIsSending(true);

    try {
      const response = await fetch('/api/rehearse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dilemma: scenario.dilemma,
          stakeholder: activeStakeholder,
          history: nextTurns.map((t) => ({ role: t.role, text: t.text })),
          userMessage: text,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        emotionalState?: string;
        coaching?: TacticalCoaching;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Unable to generate stakeholder response.');
      }

      const replyTurn: RehearsalTurn = {
        id: `s_${Date.now()}`,
        role: 'stakeholder',
        text: data.reply,
        emotionalState: data.emotionalState,
        coaching: data.coaching,
        timestamp: new Date().toISOString(),
      };

      setTranscriptsByKey((prev) => ({
        ...prev,
        [threadKey]: [...nextTurns, replyTurn],
      }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Rehearsal request failed. Check your connection.',
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleResetThread() {
    setErrorMsg(null);
    setTranscriptsByKey((prev) => {
      const copy = { ...prev };
      delete copy[threadKey];
      return copy;
    });
  }

  return (
    <main id="main-content" className="flex-1">
      <section className="obsidian-grid bg-[#070C18] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-sky-300">
                Stakeholder Rehearsal Room · {scenario.title}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                Rehearse High-Stakes Conversations Before You Walk Into the Room
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-300">
                For negotiations, founder talks, and upward feedback: test how stakeholders respond to your framing and get scored on clarity, leverage, and rapport before the real exchange.
              </p>
              <p className="mt-2 text-xs text-slate-300">
                Transcripts stay in memory for this session only and clear on refresh · AI pushback simulates plausible objections, not legal, HR, or therapy advice.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetThread}
              className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-lg border border-white/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/15 cursor-pointer whitespace-nowrap sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Conversation</span>
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)_320px]">
        {/* Left: Stakeholder Roster */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold text-slate-900">Cast Stakeholders</h2>
            <div className="mt-3 space-y-2.5">
              {stakeholders.map((person) => {
                const isSelected = person.id === activeStakeholder.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      setSelectedStakeholderId(person.id);
                      setErrorMsg(null);
                    }}
                    aria-pressed={isSelected}
                    className={`w-full rounded-lg border p-3.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50/40'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {person.name}
                      </span>
                      <UserCheck
                        className={`h-3.5 w-3.5 ${
                          isSelected ? 'text-blue-700' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">{person.role}</div>
                    <div className="mt-2 text-xs text-slate-600">
                      Posture: {person.attitude}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">Unspoken Concern</h2>
              <button
                type="button"
                onClick={() => setRevealAgenda((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
              >
                {revealAgenda ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reveal</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {revealAgenda
                ? activeStakeholder.hiddenAgenda
                : 'Hidden during rehearsal by default so you practice uncovering resistance organically.'}
            </p>
          </div>
        </aside>

        {/* Center: Conversation Transcript */}
        <section
          aria-label="Rehearsal dialogue"
          className="flex min-h-[540px] flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          <div className="bg-[#0B1221] px-5 py-4 text-white">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-base font-bold text-white">
                  {activeStakeholder.name}
                </div>
                <div className="text-xs text-slate-300">{activeStakeholder.role}</div>
              </div>
              <div className="text-xs text-slate-300">
                Current stance:{' '}
                <span className="font-semibold text-sky-300">
                  {turns[turns.length - 1]?.emotionalState || 'Engaged'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                    turn.role === 'user'
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <div
                    className={`mb-1 text-xs font-medium ${
                      turn.role === 'user' ? 'text-blue-100' : 'text-slate-600'
                    }`}
                  >
                    {turn.role === 'user' ? 'You' : activeStakeholder.name}
                  </div>
                  <p>{turn.text}</p>
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  {activeStakeholder.name} is weighing your framing...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-4">
            {errorMsg && (
              <div
                role="alert"
                className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            {turns.length <= 2 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestedOpeners.map((opener, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleSend(opener)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-blue-700 hover:text-blue-700 cursor-pointer disabled:opacity-50"
                  >
                    {opener}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-end gap-2.5"
            >
              <div className="flex-1">
                <label htmlFor="rehearsal-input" className="sr-only">
                  Your response to {activeStakeholder.name}
                </label>
                <textarea
                  id="rehearsal-input"
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={`Respond to ${activeStakeholder.name}...`}
                  className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
              <button
                type="submit"
                disabled={isSending || !draft.trim()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send &amp; Get Coaching</span>
              </button>
            </form>
          </div>
        </section>

        {/* Right: Tactical Coaching */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Live Tactical Coaching
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Real-time assessment of clarity, leverage protection, and relationship rapport.
          </p>

          {latestCoaching ? (
            <div className="mt-5 space-y-5">
              <div className="space-y-3">
                <MetricGauge label="Clarity & Specificity" value={latestCoaching.clarity} />
                <MetricGauge label="Leverage Protection" value={latestCoaching.leverage} />
                <MetricGauge label="Rapport & Trust" value={latestCoaching.rapport} />
              </div>

              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-semibold text-slate-900">What Landed / Missed</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {latestCoaching.critique}
                </p>
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Suggested Next Move</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                  {latestCoaching.nextHint}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
              Send your opening line or select one of the suggested openers to receive live coaching metrics and negotiation feedback.
            </div>
          )}
        </aside>
        </div>
      </div>
    </main>
  );
}
