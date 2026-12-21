import express from 'express';
import compression from 'compression';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { normalizeScenarioPayload } from './src/simulation/engine.ts';
import type { CalibrationEntry, GroundedSource, Scenario, ScenarioCategory } from './src/types/forkline.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.forkline-data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface FeedbackEntry {
  id: string;
  name: string;
  email: string;
  topic: 'Support' | 'Bug Report' | 'Feature Request' | 'Privacy Question';
  message: string;
  createdAt: string;
}

interface PersistedStore {
  scenarios: Scenario[];
  calibrations: CalibrationEntry[];
  feedback: FeedbackEntry[];
}

async function readStore(): Promise<PersistedStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : [],
      calibrations: Array.isArray(parsed.calibrations) ? parsed.calibrations : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch {
    return { scenarios: [], calibrations: [], feedback: [] };
  }
}

async function writeStore(store: PersistedStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractUrlCitations(interaction: { steps?: Array<Record<string, unknown>> }): GroundedSource[] {
  const seen = new Set<string>();
  const sources: GroundedSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({
                url: ann.url,
                title: typeof ann.title === 'string' ? ann.title : undefined,
              });
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 6);
}

function isTransientOverload(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('TIMEOUT')
  );
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT: primary model exceeded latency budget')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function createInteractionWithRetry(
  ai: GoogleGenAI,
  params: {
    input: string;
    system_instruction?: string;
    thinking_level?: 'low' | 'medium';
    response_format?: Record<string, unknown>;
    tools?: Array<Record<string, unknown>>;
    timeoutMs?: number;
  },
) {
  const primaryTimeout = params.timeoutMs ?? 4500;
  try {
    const generationConfig =
      params.thinking_level ? { thinking_level: params.thinking_level } : undefined;
    return await withTimeout(
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: params.input,
        system_instruction: params.system_instruction,
        generation_config: generationConfig as never,
        response_format: params.response_format as never,
        tools: params.tools as never,
        store: false,
      }),
      primaryTimeout,
    );
  } catch (err) {
    if (!isTransientOverload(err)) {
      throw err;
    }
    return await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: params.input,
      system_instruction: params.system_instruction,
      response_format: params.response_format as never,
      tools: params.tools as never,
      store: false,
    });
  }
}

const SIMULATION_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Concise 5-9 word title summarizing the decision fork.' },
    category: {
      type: 'string',
      enum: ['Career', 'Strategy', 'Conversation', 'Relocation', 'Personal'],
    },
    contextNotes: {
      type: 'string',
      description: 'Brief 1-2 sentence synthesis of key constraints and grounded context.',
    },
    horizonLabel: { type: 'string', description: 'Overall timeframe label, e.g. 24 Months.' },
    variables: {
      type: 'array',
      description: '2 to 3 key quantitative assumptions that drive the outcome.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          unit: { type: 'string' },
          min: { type: 'number' },
          max: { type: 'number' },
          step: { type: 'number' },
          defaultValue: { type: 'number' },
          description: { type: 'string' },
        },
        required: ['id', 'label', 'unit', 'min', 'max', 'step', 'defaultValue', 'description'],
      },
    },
    branches: {
      type: 'array',
      description: 'Exactly 3 distinct strategic paths: bold commit, hedged/staged bridge, and status quo/alternative.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          stance: { type: 'string' },
          summary: { type: 'string' },
          preMortem: {
            type: 'object',
            properties: {
              failureHeadline: { type: 'string' },
              rootCause: { type: 'string' },
              earlySignals: { type: 'array', items: { type: 'string' } },
              exitPlan: { type: 'string' },
            },
            required: ['failureHeadline', 'rootCause', 'earlySignals', 'exitPlan'],
          },
          nodes: {
            type: 'array',
            description: 'Exactly 3 sequential nodes for horizons 30d, 6m, and 2y.',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                horizon: { type: 'string', enum: ['30d', '6m', '2y'] },
                title: { type: 'string' },
                summary: { type: 'string' },
                secondOrderEffect: { type: 'string' },
                triggerCondition: { type: 'string' },
                baseProbability: { type: 'integer' },
                reversibility: { type: 'string', enum: ['reversible', 'partial', 'irreversible'] },
                tone: { type: 'string', enum: ['favorable', 'caution', 'critical'] },
                impacts: {
                  type: 'object',
                  properties: {
                    upsideDelta: { type: 'integer' },
                    riskDelta: { type: 'integer' },
                    leverageDelta: { type: 'integer' },
                    energyDelta: { type: 'integer' },
                  },
                  required: ['upsideDelta', 'riskDelta', 'leverageDelta', 'energyDelta'],
                },
                variableWeights: {
                  type: 'object',
                  properties: {
                    v1: { type: 'number' },
                    v2: { type: 'number' },
                    v3: { type: 'number' },
                  },
                },
              },
              required: [
                'id',
                'horizon',
                'title',
                'summary',
                'secondOrderEffect',
                'triggerCondition',
                'baseProbability',
                'reversibility',
                'tone',
                'impacts',
              ],
            },
          },
        },
        required: ['id', 'label', 'stance', 'summary', 'preMortem', 'nodes'],
      },
    },
    stakeholders: {
      type: 'array',
      description: '2 realistic stakeholders involved in or affected by this decision.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          role: { type: 'string' },
          attitude: { type: 'string' },
          hiddenAgenda: { type: 'string' },
          openingLine: { type: 'string' },
          contextPrompt: { type: 'string' },
        },
        required: ['id', 'name', 'role', 'attitude', 'hiddenAgenda', 'openingLine', 'contextPrompt'],
      },
    },
  },
  required: ['title', 'category', 'contextNotes', 'horizonLabel', 'variables', 'branches', 'stakeholders'],
};

const REHEARSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Realistic in-character response from the stakeholder (2-4 concise sentences).',
    },
    emotionalState: {
      type: 'string',
      description: '1-3 word emotional posture of the stakeholder, e.g. Guarded, Warming Up, Pressured, Convinced.',
    },
    coaching: {
      type: 'object',
      properties: {
        clarity: { type: 'integer', description: 'Score 0-100 for how clear and specific the user was.' },
        leverage: { type: 'integer', description: 'Score 0-100 for how well the user protected their interests and options.' },
        rapport: { type: 'integer', description: 'Score 0-100 for empathy and relationship preservation.' },
        critique: { type: 'string', description: '1-2 sentence sharp, honest coaching note on what just landed or missed.' },
        nextHint: { type: 'string', description: '1 concrete sentence suggesting how to frame the next move.' },
      },
      required: ['clarity', 'leverage', 'rapport', 'critique', 'nextHint'],
    },
  },
  required: ['reply', 'emotionalState', 'coaching'],
};

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/robots.txt', (req, res) => {
    const rawBase = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const baseUrl = rawBase.replace(/\/+$/, '');
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const rawBase = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const baseUrl = rawBase.replace(/\/+$/, '');
    const escapeXml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const lastmod = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${baseUrl}/`, priority: '1.0' },
      { loc: `${baseUrl}/atlas`, priority: '0.8' },
      { loc: `${baseUrl}/rehearsal`, priority: '0.8' },
      { loc: `${baseUrl}/calibration`, priority: '0.7' },
      { loc: `${baseUrl}/about`, priority: '0.6' },
      { loc: `${baseUrl}/methodology`, priority: '0.6' },
      { loc: `${baseUrl}/privacy`, priority: '0.5' },
      { loc: `${baseUrl}/terms`, priority: '0.5' },
    ];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
      ),
      '</urlset>',
    ].join('\n');
    res.type('application/xml').send(xml);
  });

  app.get('/api/state', async (_req, res) => {
    try {
      const store = await readStore();
      res.json({
        scenarios: store.scenarios,
        calibrations: store.calibrations,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load persisted state.' });
    }
  });

  app.post('/api/scenarios', async (req, res) => {
    try {
      const scenario = req.body as Scenario;
      if (!scenario || !scenario.id || !scenario.title) {
        res.status(400).json({ error: 'Invalid scenario payload.' });
        return;
      }
      const store = await readStore();
      const filtered = store.scenarios.filter((s) => s.id !== scenario.id);
      store.scenarios = [scenario, ...filtered];
      await writeStore(store);
      res.status(201).json({ scenario });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save scenario.' });
    }
  });

  app.delete('/api/scenarios/:id', async (req, res) => {
    try {
      const store = await readStore();
      store.scenarios = store.scenarios.filter((s) => s.id !== req.params.id);
      await writeStore(store);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete scenario.' });
    }
  });

  app.post('/api/calibrations', async (req, res) => {
    try {
      const entry = req.body as CalibrationEntry;
      if (!entry || !entry.id || !entry.scenarioId) {
        res.status(400).json({ error: 'Invalid calibration entry.' });
        return;
      }
      const store = await readStore();
      const filtered = store.calibrations.filter((c) => c.id !== entry.id);
      store.calibrations = [entry, ...filtered];
      await writeStore(store);
      res.status(201).json({ entry });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save calibration entry.' });
    }
  });

  app.patch('/api/calibrations/:id', async (req, res) => {
    try {
      const store = await readStore();
      const idx = store.calibrations.findIndex((c) => c.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Calibration entry not found.' });
        return;
      }
      const existing = store.calibrations[idx];
      const body = req.body as Partial<CalibrationEntry>;
      const updated: CalibrationEntry = { ...existing };

      if (body.status === 'active' || body.status === 'resolved') {
        updated.status = body.status;
      }
      if (typeof body.actualOutcomeScore === 'number' && Number.isFinite(body.actualOutcomeScore)) {
        updated.actualOutcomeScore = Math.max(0, Math.min(100, Math.round(body.actualOutcomeScore)));
      }
      if (typeof body.reflection === 'string') {
        updated.reflection = body.reflection.trim().slice(0, 2000);
      }
      if (Array.isArray(body.tripwires)) {
        updated.tripwires = body.tripwires
          .filter((tw): tw is CalibrationEntry['tripwires'][number] =>
            Boolean(tw) && typeof tw.id === 'string' && typeof tw.signal === 'string' && typeof tw.checked === 'boolean',
          )
          .slice(0, 20)
          .map((tw) => ({
            id: tw.id.slice(0, 80),
            signal: tw.signal.slice(0, 300),
            checked: tw.checked,
          }));
      }

      store.calibrations[idx] = updated;
      await writeStore(store);
      res.json({ entry: updated });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update calibration entry.' });
    }
  });

  app.post('/api/feedback', async (req, res) => {
    try {
      const { name, email, topic, message } = req.body as {
        name?: string;
        email?: string;
        topic?: string;
        message?: string;
      };
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
      const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 180) : '';
      const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 2000) : '';
      const validTopics = ['Support', 'Bug Report', 'Feature Request', 'Privacy Question'] as const;
      const cleanTopic = validTopics.includes(topic as (typeof validTopics)[number])
        ? (topic as FeedbackEntry['topic'])
        : 'Support';

      if (cleanMessage.length < 10) {
        res.status(400).json({ error: 'Please include at least 10 characters in your message.' });
        return;
      }
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
        return;
      }

      const entry: FeedbackEntry = {
        id: `fb_${Date.now().toString(36)}`,
        name: cleanName || 'Anonymous',
        email: cleanEmail,
        topic: cleanTopic,
        message: cleanMessage,
        createdAt: new Date().toISOString(),
      };

      const store = await readStore();
      store.feedback = [entry, ...store.feedback].slice(0, 200);
      await writeStore(store);

      res.status(201).json({ ok: true, id: entry.id });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save message.' });
    }
  });

  app.post('/api/simulate', async (req, res) => {
    try {
      const { dilemma, contextNotes, category, horizonLabel, useSearchGrounding } = req.body as {
        dilemma?: string;
        contextNotes?: string;
        category?: ScenarioCategory;
        horizonLabel?: string;
        useSearchGrounding?: boolean;
      };

      const trimmedDilemma = typeof dilemma === 'string' ? dilemma.trim() : '';
      if (trimmedDilemma.length < 12) {
        res.status(400).json({ error: 'Please describe your decision dilemma in at least 12 characters.' });
        return;
      }

      const ai = getGeminiClient();

      let groundedContextText = '';
      let sources: GroundedSource[] = [];

      if (useSearchGrounding) {
        try {
          const searchInteraction = await createInteractionWithRetry(ai, {
            input: `Provide 3-5 concise, objective real-world benchmarks, market statistics, or practical constraints relevant to evaluating this decision:\n\nDilemma: ${trimmedDilemma}\nExtra context: ${contextNotes || 'None'}`,
            tools: [{ type: 'google_search' }],
          });
          groundedContextText = searchInteraction.output_text ?? '';
          sources = extractUrlCitations(searchInteraction as unknown as { steps?: Array<Record<string, unknown>> });
        } catch {
          // Grounding is optional enrichment; proceed cleanly with core causal model.
        }
      }

      const prompt = [
        `Build a structured second-order consequence simulation for this real-world dilemma.`,
        `Dilemma: ${trimmedDilemma}`,
        contextNotes ? `User constraints & context: ${contextNotes}` : '',
        category ? `Preferred category: ${category}` : '',
        horizonLabel ? `Target horizon: ${horizonLabel}` : 'Target horizon: 24 Months',
        groundedContextText ? `Real-world reference facts:\n${groundedContextText}` : '',
        `Instructions:`,
        `- Define 2 or 3 quantitative variables (use IDs like "v1", "v2", "v3" or descriptive snake_case, and assign matching variableWeights keys "v1", "v2", "v3" or the exact variable IDs on each node between -1.0 and 1.0).`,
        `- Create 3 genuinely distinct strategic branches: (1) Bold commitment, (2) Staged / hedged / reversible experiment, (3) Status quo or alternative pivot.`,
        `- For each branch, map 3 sequential nodes at horizons "30d", "6m", and "2y" with concrete second-order effects (what happens AFTER the first consequence) and realistic impact deltas (-25 to +25).`,
        `- Write a candid Pre-Mortem for each branch: assume it failed in 12 months and name the exact failure headline, root cause, 2-3 observable early signals, and a concrete exit plan.`,
        `- Create 2 realistic stakeholders affected by or involved in this choice for live conversation rehearsal.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await createInteractionWithRetry(ai, {
        system_instruction:
          'You are forklinx, an analytical second-order consequence and decision simulator. Avoid generic advice or motivational fluff. Model concrete trade-offs, second-order ripples, reversibility, and failure modes.',
        input: prompt,
        thinking_level: 'medium',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SIMULATION_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Simulation model returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      // Map positional variableWeights (v1, v2, v3) onto actual variable IDs when needed
      if (Array.isArray(parsed.variables) && Array.isArray(parsed.branches)) {
        const varIds = (parsed.variables as Array<Record<string, unknown>>).map((v, idx) =>
          String(v.id || `var_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
        );
        for (const branch of parsed.branches as Array<Record<string, unknown>>) {
          if (Array.isArray(branch.nodes)) {
            for (const node of branch.nodes as Array<Record<string, unknown>>) {
              const weights = (node.variableWeights ?? {}) as Record<string, number>;
              const remapped: Record<string, number> = {};
              varIds.forEach((vid, i) => {
                if (typeof weights[vid] === 'number') {
                  remapped[vid] = weights[vid];
                } else if (typeof weights[`v${i + 1}`] === 'number') {
                  remapped[vid] = weights[`v${i + 1}`];
                }
              });
              node.variableWeights = remapped;
            }
          }
        }
      }

      const scenario = normalizeScenarioPayload(parsed, {
        dilemma: trimmedDilemma,
        category,
        horizonLabel,
      });

      if (sources.length > 0) {
        scenario.sources = sources;
      }

      const store = await readStore();
      store.scenarios = [scenario, ...store.scenarios.filter((s) => s.id !== scenario.id)];
      await writeStore(store);

      res.json({ scenario });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Simulation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/rehearse', async (req, res) => {
    try {
      const { dilemma, stakeholder, history, userMessage } = req.body as {
        dilemma?: string;
        stakeholder?: {
          name: string;
          role: string;
          attitude: string;
          hiddenAgenda: string;
          contextPrompt: string;
        };
        history?: Array<{ role: 'user' | 'stakeholder'; text: string }>;
        userMessage?: string;
      };

      const trimmedMessage = typeof userMessage === 'string' ? userMessage.trim() : '';
      if (!trimmedMessage || !stakeholder) {
        res.status(400).json({ error: 'Stakeholder details and message are required.' });
        return;
      }

      const ai = getGeminiClient();

      const transcript = (history ?? [])
        .slice(-8)
        .map((turn) => `${turn.role === 'user' ? 'User' : stakeholder.name}: ${turn.text}`)
        .join('\n');

      const prompt = [
        `Decision context: ${dilemma || 'High-stakes negotiation'}`,
        `Your persona: ${stakeholder.name} (${stakeholder.role})`,
        `Attitude: ${stakeholder.attitude}`,
        `Hidden concern you only soften if genuinely addressed: ${stakeholder.hiddenAgenda}`,
        `Guidance: ${stakeholder.contextPrompt}`,
        transcript ? `Conversation so far:\n${transcript}` : '',
        `User's latest message: ${trimmedMessage}`,
        `Respond in character as ${stakeholder.name}, and provide candid tactical coaching on the user's message.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await createInteractionWithRetry(ai, {
        system_instruction:
          'You play a realistic human stakeholder in a high-stakes rehearsal simulator AND simultaneously act as an executive negotiation coach. Stay grounded, nuanced, and realistic—never theatrical.',
        input: prompt,
        thinking_level: 'low',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: REHEARSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Rehearsal model returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Rehearsal failed.';
      res.status(500).json({ error: message });
    }
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const hasDistBuild = existsSync(path.join(distDir, 'index.html'));
  const serveBuiltAssets =
    process.env.NODE_ENV === 'production' ||
    (hasDistBuild && process.env.NODE_ENV !== 'development');

  if (serveBuiltAssets) {
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    const indexHtmlPath = path.join(distDir, 'index.html');
    const rawIndexHtml = hasDistBuild ? await fs.readFile(indexHtmlPath, 'utf8') : '';
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      const configuredBase = (process.env.APP_URL || '').replace(/\/+$/, '');
      if (rawIndexHtml && configuredBase) {
        const currentUrl = `${configuredBase}${req.path === '/' ? '/' : req.path}`;
        const html = rawIndexHtml
          .replaceAll('https://forklinx.ai.studio/og-image.jpg', `${configuredBase}/og-image.jpg`)
          .replace('content="https://forklinx.ai.studio/"', `content="${currentUrl}"`);
        res.type('html').send(html);
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`forklinx server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start forklinx server:', err);
  process.exit(1);
});
