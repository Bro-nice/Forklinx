import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Send } from 'lucide-react';

export type InfoPageSection = 'about' | 'methodology' | 'privacy' | 'terms';

interface InfoPageProps {
  section: InfoPageSection;
  onNavigatePath: (path: string) => void;
}

const SECTION_LINKS: Array<{ id: InfoPageSection; path: string; label: string }> = [
  { id: 'about', path: '/about', label: 'About & Contact' },
  { id: 'methodology', path: '/methodology', label: 'Methodology' },
  { id: 'privacy', path: '/privacy', label: 'Privacy Policy' },
  { id: 'terms', path: '/terms', label: 'Terms of Use' },
];

const TOPICS = ['Support', 'Bug Report', 'Feature Request', 'Privacy Question'] as const;

export function InfoPage({ section, onNavigatePath }: InfoPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('Support');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    <main id="main-content" className="flex-1">
      <section className="obsidian-grid bg-[#070C18] text-white">
        <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePath('/');
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Simulator</span>
          </a>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
            {section === 'about' && 'About forklinx & Contact'}
            {section === 'methodology' && 'How Scoring & Simulations Work'}
            {section === 'privacy' && 'Privacy Policy & Data Handling'}
            {section === 'terms' && 'Terms of Use & Scope'}
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
            {section === 'about' &&
              'Independent software built to help founders, operators, and individuals think past the first consequence before committing.'}
            {section === 'methodology' &&
              'Structured scenario generation paired with deterministic, client-side formulas you can inspect and stress-test directly.'}
            {section === 'privacy' &&
              'Plain-English summary of what stays in your browser, what is sent once to Gemini (store: false), and how to remove your data.'}
            {section === 'terms' &&
              'Clear boundaries for using forklinx as a decision-support and rehearsal workspace.'}
          </p>

          <nav
            aria-label="Transparency and policy pages"
            className="mt-7 flex flex-wrap items-center gap-2 border-t border-white/15 pt-5"
          >
            {SECTION_LINKS.map((item) => {
              const active = section === item.id;
              return (
                <a
                  key={item.id}
                  href={item.path}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(item.path);
                  }}
                  className={`inline-flex min-h-[44px] items-center rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {section === 'about' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <p className="text-base font-medium leading-relaxed text-slate-900">
                  forklinx exists to help people think past the first consequence—turning fuzzy, high-stakes dilemmas into calm, inspectable choices before committing.
                </p>
                <p className="text-sm leading-relaxed text-slate-700">
                  Most major mistakes in career, business strategy, and relationships happen when we compare only the immediate outcome against our best-case wish list. forklinx slows that impulse down into three divergent paths, candid failure pre-mortems, and realistic conversation rehearsal.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 border-y border-slate-200 py-6 sm:grid-cols-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">What forklinx is</h2>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                    <li>· An interactive second-order decision simulator</li>
                    <li>· A structured pre-mortem and early tripwire checklist</li>
                    <li>· A private rehearsal room for difficult conversations</li>
                    <li>· A personal calibration log comparing forecasts to reality</li>
                  </ul>
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">What forklinx is not</h2>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                    <li>· Not legal, financial, HR, or medical counsel</li>
                    <li>· Not an oracle promising guaranteed future outcomes</li>
                    <li>· Not an ad-funded network selling user data</li>
                    <li>· Not gated behind accounts or subscription billing</li>
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 border-b border-slate-200 pb-6 sm:grid-cols-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">Who it is built for</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Founders weighing pivots or equity splits, operators preparing high-stakes negotiations, and career changers comparing big personal leaps without building spreadsheets.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900">Pricing &amp; access</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Currently 100% free with no account, subscription, or credit card required. Paid team plans are not offered yet; if pricing changes in the future, it will be posted clearly here.
                  </p>
                </div>
              </div>

              <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-20 space-y-4">
                <div>
                  <h2 id="contact-heading" className="font-display text-xl font-bold text-slate-900">
                    Contact &amp; Support
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    Questions about scoring, bug reports, or data cleanup requests? Send a note below—it saves directly to this workspace&apos;s support queue.
                  </p>
                </div>

                {submittedId ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                      Message saved to support queue
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-700">
                      Thank you for reaching out. Your note has been recorded (reference{' '}
                      <span className="font-mono font-semibold">{submittedId}</span>).
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedId(null)}
                      className="mt-5 min-h-[44px] rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                    >
                      Send Another Note
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="page-contact-name" className="block text-xs font-semibold text-slate-900">
                          Your name (optional)
                        </label>
                        <input
                          id="page-contact-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Alex Rivera"
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="page-contact-email" className="block text-xs font-semibold text-slate-900">
                          Reply email (optional)
                        </label>
                        <input
                          id="page-contact-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="page-contact-topic" className="block text-xs font-semibold text-slate-900">
                        Topic
                      </label>
                      <select
                        id="page-contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value as (typeof TOPICS)[number])}
                        className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-blue-700 focus:outline-none sm:text-sm"
                      >
                        {TOPICS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="page-contact-message" className="block text-xs font-semibold text-slate-900">
                        Message
                      </label>
                      <textarea
                        id="page-contact-message"
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="How can we help or improve forklinx?"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 sm:text-sm"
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
              </section>
            </div>
          )}

          {section === 'methodology' && (
            <div className="space-y-6">
              <p className="text-base leading-relaxed text-slate-800">
                Every simulation separates <strong>structured scenario generation</strong> from{' '}
                <strong>deterministic client-side math</strong>, so you can inspect and adjust assumptions directly without black-box score jumps.
              </p>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                <div className="py-5">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    1. Three Distinct Branches (30d · 6m · 2y)
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Each prompt generates a bold commitment, a staged reversible test, and a status-quo or alternative pivot—mapped across near-term, compounding, and long-term milestones.
                  </p>
                </div>
                <div className="py-5">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    2. Weighted Sensitivity Recalculation
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Moving any assumption slider adjusts node likelihoods within 5%–95% using explicit variable weights, then recalculates Upside, Downside Exposure, Reversibility, and overall Viability (0–100) using deterministic formulas directly in your browser.
                  </p>
                </div>
                <div className="py-5">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    3. Pre-Mortems &amp; Calibration Loop
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Every branch assumes failure 12 months ahead to surface concrete root causes and early warning signals. When you commit to a path and later log an actual score, forklinx plots predicted vs. real outcomes to measure your personal optimism or caution bias.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                Core calculation functions are covered by automated unit tests to verify deterministic, bounded scoring across slider changes, share-link encoding, and calibration statistics.
              </p>
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-6">
              <p className="text-xs font-medium text-slate-600">Last updated: December 2026</p>
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Local-First Workspace Storage
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Your simulated scenarios, assumption slider values, checked tripwires, and calibration logs are saved in your browser&apos;s <span className="font-mono">localStorage</span> and in the workspace data store on this server instance so you can return to them across sessions. No account, password, or payment card is required.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    AI Processing &amp; Optional Web Grounding
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    When you generate a custom simulation or send a rehearsal message, that prompt is sent once through this app&apos;s backend to the Gemini API with <span className="font-mono">store: false</span> solely to return your structured response. Web benchmark grounding is optional—uncheck the search grounding box before running a simulation to keep sensitive topics out of search queries.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Session-Only Rehearsal Transcripts
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Stakeholder rehearsal conversations live only in your current browser tab&apos;s memory and are cleared when you refresh or reset the thread.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Shared Snapshot Links
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    When you copy an interactive share link, your scenario and slider assumptions are encoded directly in the URL hash fragment. Only share links with people you trust.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">Your Data Controls</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    You can delete any custom scenario from the{' '}
                    <a
                      href="/atlas"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath('/atlas');
                      }}
                      className="font-medium text-blue-700 underline underline-offset-2"
                    >
                      Scenario Atlas
                    </a>{' '}
                    at any time, clear browser site data to wipe local caches, or reach out via the{' '}
                    <a
                      href="/about#contact"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigatePath('/about#contact');
                      }}
                      className="font-medium text-blue-700 underline underline-offset-2"
                    >
                      Contact form
                    </a>{' '}
                    to request feedback removal from this workspace.
                  </p>
                </div>
              </div>
            </div>
          )}

          {section === 'terms' && (
            <div className="space-y-6">
              <p className="text-xs font-medium text-slate-600">Last updated: December 2026</p>
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Decision-Support Only
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    forklinx provides structured modeling, scenario exploration, and communication rehearsal for informational and reflective purposes only. Nothing generated by forklinx constitutes legal, financial, tax, HR, medical, or psychological advice.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    No Guaranteed Outcomes
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Viability scores, probabilities, and pre-mortem scenarios are structured estimates based on user inputs and AI modeling. You remain solely responsible for verifying facts and making real-world decisions.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    No Billing or Lock-In
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    This workspace currently charges no subscription fees and requires no credit card or account registration. Because there are no paid charges, there are no recurring renewals or refund restrictions to manage.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">Acceptable Use</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Do not submit secrets, passwords, government IDs, or third-party confidential documents you are not authorized to share into simulation prompts.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
