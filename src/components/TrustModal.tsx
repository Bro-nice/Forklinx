import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Send, X } from 'lucide-react';

export type TrustSection = 'about' | 'methodology' | 'privacy' | 'terms' | 'contact';

interface TrustModalProps {
  activeSection: TrustSection | null;
  onSelectSection: (section: TrustSection) => void;
  onClose: () => void;
}

const SECTION_TABS: Array<{ id: TrustSection; label: string }> = [
  { id: 'about', label: 'About' },
  { id: 'methodology', label: 'Methodology' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms' },
  { id: 'contact', label: 'Contact' },
];

const TOPICS = ['Support', 'Bug Report', 'Feature Request', 'Privacy Question'] as const;

export function TrustModal({ activeSection, onSelectSection, onClose }: TrustModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('Support');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSection) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection, onClose]);

  if (!activeSection) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 10) {
      setError('Please describe your question or feedback in at least 10 characters.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Could not save your message.');
      }
      setSubmittedId(data.id ?? 'recorded');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trust-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070C18]/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Dark Obsidian Modal Header */}
        <div className="bg-[#0B1221] px-6 pb-4 pt-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-sky-300">forklinx transparency center</p>
              <h2
                id="trust-modal-title"
                className="mt-1 font-display text-xl font-bold text-white sm:text-2xl"
              >
                {activeSection === 'about' && 'About forklinx & Our Mission'}
                {activeSection === 'methodology' && 'How Scoring & Simulations Work'}
                {activeSection === 'privacy' && 'Privacy Policy & Data Handling'}
                {activeSection === 'terms' && 'Terms of Use & Scope'}
                {activeSection === 'contact' && 'Contact & Support'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Trust and policy sections"
            className="mt-4 flex flex-wrap items-center gap-1.5"
          >
            {SECTION_TABS.map((tab) => {
              const isActive = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSubmittedId(null);
                    setError(null);
                    onSelectSection(tab.id);
                  }}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 text-sm leading-relaxed text-slate-700">
          {activeSection === 'about' && (
            <div className="space-y-5">
              <p className="text-base font-medium text-slate-900">
                forklinx exists to help people think past the first consequence—turning fuzzy, high-stakes dilemmas into calm, inspectable choices before committing.
              </p>
              <p>
                Most major mistakes in career, business strategy, and relationships happen when we compare only the immediate outcome against our best-case wish list. forklinx slows that impulse down into three divergent paths, candid failure pre-mortems, and realistic conversation rehearsal.
              </p>
              <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">What forklinx is</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    <li>· An interactive second-order decision simulator</li>
                    <li>· A structured pre-mortem and early tripwire checklist</li>
                    <li>· A safe rehearsal room for difficult conversations</li>
                    <li>· A personal calibration log comparing forecasts to reality</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">What forklinx is not</h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    <li>· Not a hiring marketplace or video-resume tool</li>
                    <li>· Not legal, financial, HR, or medical counsel</li>
                    <li>· Not an oracle promising guaranteed future outcomes</li>
                    <li>· Not an ad-funded social network selling user data</li>
                  </ul>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                forklinx operates as an independent software workspace built without accounts, subscription walls, or fabricated usage metrics.
              </p>
            </div>
          )}

          {activeSection === 'methodology' && (
            <div className="space-y-5">
              <p>
                Every simulation separates <strong>structured scenario generation</strong> from <strong>deterministic client-side math</strong>, so you can inspect and adjust assumptions directly without black-box score jumps.
              </p>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                <div className="py-3.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    1. Three Distinct Branches (30d · 6m · 2y)
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Each prompt generates a bold commitment, a staged reversible test, and a status-quo or alternative pivot—mapped across near-term, compounding, and long-term milestones.
                  </p>
                </div>
                <div className="py-3.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    2. Weighted Sensitivity Recalculation
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Moving any assumption slider adjusts node likelihoods within 5%–95% using explicit variable weights, then recalculates Upside, Downside Exposure, Reversibility, and overall Viability (0–100) using deterministic formulas in the browser.
                  </p>
                </div>
                <div className="py-3.5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    3. Pre-Mortems &amp; Calibration Loop
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Every branch assumes failure 12 months ahead to surface concrete root causes and early signals. When you commit to a path and later log an actual score, forklinx plots predicted vs. real outcomes to measure your personal optimism or caution bias.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                Core calculation functions are unit-tested to ensure deterministic, bounded scoring across slider changes and calibration logs.
              </p>
            </div>
          )}

          {activeSection === 'privacy' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">Last updated: December 2026</p>
              <div className="space-y-4 text-sm text-slate-700">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Local-First Workspace Storage</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Your simulated scenarios, assumption slider values, checked tripwires, and calibration logs are saved in your browser&apos;s <span className="font-mono">localStorage</span> and in the workspace data store on this server instance so you can return to them across sessions. You do not need an account, password, or payment card to use forklinx.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">AI Processing &amp; Optional Web Grounding</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    When you generate a custom simulation or send a rehearsal message, that prompt is sent through this app&apos;s backend to the Gemini API with <span className="font-mono">store: false</span> solely to return your structured response. Web benchmark grounding is optional—uncheck the search grounding box before running a simulation to keep sensitive topics out of search queries.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Session-Only Rehearsal Transcripts</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Stakeholder rehearsal conversations live only in your current browser tab&apos;s memory and are cleared when you refresh or reset the thread.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Shared Snapshot Links</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    When you copy an interactive share link, your scenario and slider assumptions are encoded directly in the URL hash fragment. Only share links with people you trust.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Your Data Controls</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    You can delete any custom scenario from the Atlas at any time, clear browser site data to wipe local caches, or reach out via the Contact tab to request feedback removal from this workspace.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'terms' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">Last updated: December 2026</p>
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Decision-Support Only</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    forklinx provides structured modeling, scenario exploration, and communication rehearsal for informational and reflective purposes only. Nothing generated by forklinx constitutes legal, financial, tax, HR, medical, or psychological advice.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">No Guaranteed Outcomes</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Viability scores, probabilities, and pre-mortem scenarios are structured estimates based on user inputs and AI modeling. You remain solely responsible for verifying facts and making real-world decisions.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">No Billing or Lock-In</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    This workspace currently charges no subscription fees and requires no credit card or account registration. Because there are no paid charges, there are no recurring renewals or refund restrictions to manage.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">Acceptable Use</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Do not submit secrets, passwords, government IDs, or third-party confidential documents you are not authorized to share into simulation prompts.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'contact' && (
            <div>
              {submittedId ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                    Message saved to support queue
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-700">
                    Thank you for reaching out. Your note has been recorded (reference <span className="font-mono font-semibold">{submittedId}</span>).
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedId(null)}
                    className="mt-5 min-h-[40px] rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                  <p className="text-xs leading-relaxed text-slate-600">
                    Have a question about how scores work, spotted an issue, or want to request data cleanup? Send a note below—it writes directly to this workspace&apos;s support log.
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-900">
                        Your name (optional)
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Alex Rivera"
                        className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-900">
                        Reply email (optional)
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-900">
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value as (typeof TOPICS)[number])}
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-900">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can we help or improve forklinx?"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                    >
                      {error}
                    </div>
                  )}

                  <div className="flex justify-end border-t border-slate-200 pt-4">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
