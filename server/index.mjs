import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const ENGINE_PATH = path.resolve(ROOT_DIR, 'dist-server/engine.mjs');

// Load local .env automatically (zero dependency; never overwrites real env vars or logs values)
const ENV_FILE = path.resolve(ROOT_DIR, '.env');
if (fs.existsSync(ENV_FILE)) {
  try {
    const rawEnv = fs.readFileSync(ENV_FILE, 'utf8');
    for (const line of rawEnv.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch (err) {
    console.warn('Warning: could not read .env file:', err?.message);
  }
}

const DATA_PATH = path.resolve(
  ROOT_DIR,
  process.env.BRIEFREADY_DATA_PATH || '.data/briefs.json',
);

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const LLM_PROVIDER_PREF = (process.env.LLM_PROVIDER || 'auto').trim().toLowerCase();
const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const GEMINI_MODEL = (process.env.GEMINI_MODEL || process.env.LLM_MODEL || 'gemini-3.5-flash-lite').trim();
const GEMINI_FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY?.trim() || '';
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1')
  .trim()
  .replace(/\/$/, '');
const OPENAI_MODEL = (process.env.OPENAI_MODEL || process.env.LLM_MODEL || 'gpt-4o-mini').trim();
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function resolveActiveProvider() {
  if (LLM_PROVIDER_PREF === 'gemini') return GEMINI_API_KEY ? 'gemini' : null;
  if (LLM_PROVIDER_PREF === 'openai') return OPENAI_API_KEY ? 'openai' : null;
  if (GEMINI_API_KEY) return 'gemini';
  if (OPENAI_API_KEY) return 'openai';
  return null;
}

const ACTIVE_PROVIDER = resolveActiveProvider();
const ACTIVE_MODEL =
  ACTIVE_PROVIDER === 'gemini'
    ? GEMINI_MODEL
    : ACTIVE_PROVIDER === 'openai'
      ? OPENAI_MODEL
      : null;

if (!fs.existsSync(ENGINE_PATH)) {
  console.error(
    'Missing dist-server/engine.mjs. Run "npm run build" first so the shared requirement engine is compiled.',
  );
  process.exit(1);
}

const engine = await import(`file://${ENGINE_PATH.replace(/\\/g, '/')}`);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin) || ALLOWED_ORIGINS.includes('*')) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
  }),
);

// Security response headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Lightweight in-memory rate limiter for analysis/diff endpoints (45 req/min/IP)
const rateBuckets = new Map();
function rateLimit(req, res, next) {
  const key = req.ip || 'local';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 45;
  const existing = rateBuckets.get(key) || [];
  const fresh = existing.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    res.status(429).json({
      error: 'Too many analysis requests. Please wait a minute and try again.',
    });
    return;
  }
  fresh.push(now);
  rateBuckets.set(key, fresh);
  if (rateBuckets.size > 500) {
    for (const [k, list] of rateBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) rateBuckets.delete(k);
    }
  }
  next();
}

// Strict Zod v4 validation schemas (no z.any())
const CategoryEnum = z.enum([
  'Deliverable',
  'Feature',
  'Constraint',
  'Timeline',
  'Responsibility',
  'Content',
  'Budget',
  'Acceptance',
  'Scope',
]);

const AnalyzeBodySchema = z.object({
  request: z
    .string()
    .trim()
    .min(4, 'Request must be at least 4 characters.')
    .max(25000, 'Request exceeds the 25,000-character safety limit.'),
  useAi: z.boolean().optional().default(false),
});

const BaselineRequirementSchema = z.object({
  id: z.string().max(64),
  title: z.string().max(240),
  description: z.string().max(2000),
  category: CategoryEnum,
  status: z.enum(['Confirmed', 'Unclear', 'Missing']),
  sourceQuote: z.string().max(2000).nullable(),
  quoteStart: z.number().nullable(),
  quoteEnd: z.number().nullable(),
  evidenceVerified: z.boolean(),
  vagueTerms: z.array(z.string().max(80)).max(30),
  rationale: z.string().max(1500),
});

const BaselineContradictionSchema = z.object({
  id: z.string().max(64),
  title: z.string().max(240),
  explanation: z.string().max(2000),
  severity: z.enum(['High', 'Medium', 'Low']),
  quoteA: z.string().max(2000),
  quoteB: z.string().max(2000),
  quoteAStart: z.number().nullable(),
  quoteAEnd: z.number().nullable(),
  quoteBStart: z.number().nullable(),
  quoteBEnd: z.number().nullable(),
  resolutionQuestion: z.string().max(1000),
});

const DiffBodySchema = z.object({
  baseline: z.object({
    originalRequest: z.string().min(1).max(25000),
    clarityScore: z.number().min(0).max(100),
    requirements: z.array(BaselineRequirementSchema).max(120),
    contradictions: z.array(BaselineContradictionSchema).max(40),
  }),
  revisedRequest: z.string().trim().min(4).max(25000),
});

const SavedBriefBodySchema = z.object({
  id: z.string().regex(/^BR-[A-Z0-9-]+$/i, 'Invalid brief ID format.'),
  title: z.string().trim().min(1).max(200),
  clarityScore: z.number().min(0).max(100),
  analysis: z.object({
    id: z.string().max(64),
    originalRequest: z.string().max(25000),
    clarityScore: z.number().min(0).max(100),
    engineMode: z.enum(['deterministic', 'hybrid-gemini', 'hybrid-openai']),
  }).passthrough(),
});

const AiEnhancementSchema = z.object({
  additionalRequirements: z
    .array(
      z.object({
        title: z.string().min(2).max(140),
        category: CategoryEnum,
        status: z.enum(['Confirmed', 'Unclear']),
        sourceQuote: z.string().min(2).max(320),
        rationale: z.string().min(2).max(360),
      }),
    )
    .max(10)
    .default([]),
  additionalContradictions: z
    .array(
      z.object({
        title: z.string().min(4).max(160),
        severity: z.enum(['High', 'Medium', 'Low']),
        explanation: z.string().min(6).max(400),
        quoteA: z.string().min(3).max(300),
        quoteB: z.string().min(3).max(300),
        resolutionQuestion: z.string().min(6).max(300),
      }),
    )
    .max(4)
    .default([]),
  additionalQuestions: z
    .array(
      z.object({
        priority: z.enum(['P1', 'P2', 'P3']),
        category: z.string().min(2).max(60),
        question: z.string().min(6).max(300),
        whyItMatters: z.string().min(4).max(240),
      }),
    )
    .max(5)
    .default([]),
});

function formatZodIssues(zodError) {
  return zodError.issues.map((issue) => ({
    path: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

/**
 * Safely parses JSON even when an LLM accidentally wraps output in ```json fences.
 */
function parseJsonSafely(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('Empty LLM response body');
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced);
}

/**
 * Fetch wrapper with per-attempt timeout and bounded retry on transient failures only.
 */
async function fetchWithRetry(url, options, { timeoutMs = 14000, maxRetries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) return res;

      // Retry only on transient rate limit / gateway errors
      if ([429, 502, 503, 504].includes(res.status) && attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw new Error(`LLM provider returned HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const isTimeoutOrNetwork =
        err?.name === 'AbortError' || /fetch failed|ECONNRESET|ETIMEDOUT/i.test(err?.message || '');
      if (isTimeoutOrNetwork && attempt < maxRetries) {
        const delayMs = 600 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      break;
    }
  }
  throw lastError || new Error('LLM request failed');
}

function buildLlmPrompt(baseResult) {
  return [
    'You are BriefReady, a strict evidence-grounded requirements analyst.',
    'Review the client request below and identify any additional explicit requirements, subtle contradictions, or important clarification questions missed by the baseline rule extractor.',
    'STRICT RULES:',
    '1. NEVER invent details or assume unstated features.',
    '2. Every item in additionalRequirements MUST cite an EXACT verbatim substring from the client request as sourceQuote.',
    '3. Every item in additionalContradictions MUST cite TWO EXACT verbatim substrings (quoteA and quoteB) from the client request. Omit if none.',
    '4. Keep output strictly valid JSON with keys: additionalRequirements, additionalContradictions, additionalQuestions.',
    '5. Allowed categories: Deliverable, Feature, Constraint, Timeline, Responsibility, Content, Budget, Acceptance, Scope.',
    '6. Allowed statuses: Confirmed, Unclear. Allowed priorities: P1, P2, P3. Allowed severities: High, Medium, Low.',
    '',
    'Already extracted titles (do not duplicate):',
    baseResult.requirements
      .filter((r) => r.status !== 'Missing')
      .map((r) => `- ${r.title}`)
      .join('\n') || '(none)',
    '',
    'Already flagged contradictions (do not duplicate):',
    baseResult.contradictions.map((c) => `- ${c.title}`).join('\n') || '(none)',
    '',
    'CLIENT REQUEST (verbatim):',
    baseResult.originalRequest,
  ].join('\n');
}

function extractInteractionText(payload) {
  if (typeof payload?.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text;
  }
  if (Array.isArray(payload?.steps)) {
    // Prefer explicit model_output steps (skip thought steps)
    for (let i = payload.steps.length - 1; i >= 0; i--) {
      const step = payload.steps[i];
      if (step?.type && step.type !== 'model_output') continue;
      if (Array.isArray(step?.content)) {
        const tp = step.content.find((c) => typeof c?.text === 'string' && c.text.trim());
        if (tp) return tp.text;
      }
      if (typeof step?.text === 'string' && step.text.trim()) return step.text;
      if (typeof step?.content === 'string' && step.content.trim()) return step.content;
    }
  }
  if (Array.isArray(payload?.outputs)) {
    for (let i = payload.outputs.length - 1; i >= 0; i--) {
      const out = payload.outputs[i];
      if (typeof out?.text === 'string' && out.text.trim()) return out.text;
      if (Array.isArray(out?.content)) {
        const textPart = out.content.find((c) => typeof c?.text === 'string' && c.text.trim());
        if (textPart) return textPart.text;
      }
      if (typeof out?.content === 'string' && out.content.trim()) return out.content;
    }
  }
  if (typeof payload?.candidates?.[0]?.content?.parts?.[0]?.text === 'string') {
    return payload.candidates[0].content.parts[0].text;
  }
  throw new Error('Interactions API returned no readable text output');
}

async function callGemini(prompt) {
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const modelChain = [...new Set([GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS])];
  let lastErr;

  for (let i = 0; i < modelChain.length; i++) {
    const model = modelChain[i];
    try {
      const response = await fetchWithRetry(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_API_KEY,
          },
          body: JSON.stringify({
            model,
            input: prompt,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  additionalRequirements: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        category: {
                          type: 'string',
                          enum: [
                            'Deliverable',
                            'Feature',
                            'Constraint',
                            'Timeline',
                            'Responsibility',
                            'Content',
                            'Budget',
                            'Acceptance',
                            'Scope',
                          ],
                        },
                        status: { type: 'string', enum: ['Confirmed', 'Unclear'] },
                        sourceQuote: { type: 'string' },
                        rationale: { type: 'string' },
                      },
                    required: ['title', 'category', 'status', 'sourceQuote', 'rationale'],
                  },
                },
                additionalContradictions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      severity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                      explanation: { type: 'string' },
                      quoteA: { type: 'string' },
                      quoteB: { type: 'string' },
                      resolutionQuestion: { type: 'string' },
                    },
                    required: ['title', 'severity', 'explanation', 'quoteA', 'quoteB', 'resolutionQuestion'],
                  },
                },
                additionalQuestions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      priority: { type: 'string', enum: ['P1', 'P2', 'P3'] },
                      category: { type: 'string' },
                      question: { type: 'string' },
                      whyItMatters: { type: 'string' },
                    },
                    required: ['priority', 'category', 'question', 'whyItMatters'],
                  },
                },
              },
              required: ['additionalRequirements', 'additionalContradictions', 'additionalQuestions'],
              },
            },
          }),
        },
        { timeoutMs: i === 0 && modelChain.length > 1 ? 10000 : 22000, maxRetries: i === 0 && modelChain.length > 1 ? 0 : 1 },
      );

      const payload = await response.json();
      const text = extractInteractionText(payload);
      return { text, modelUsed: payload?.model || model, fellBackFrom: i > 0 ? GEMINI_MODEL : null };
    } catch (err) {
      lastErr = err;
      console.warn(`Gemini model "${model}" unavailable (${err?.message}); ${i < modelChain.length - 1 ? 'trying fallback…' : 'exhausted model list.'}`);
    }
  }
  throw lastErr || new Error('All configured Gemini models failed');
}

async function callOpenAiCompatible(prompt) {
  const endpoint = `${OPENAI_BASE_URL}/chat/completions`;
  const response = await fetchWithRetry(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are BriefReady. Output strictly valid JSON matching { additionalRequirements: [], additionalQuestions: [] }. Never invent facts.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const payload = await response.json();
  return payload?.choices?.[0]?.message?.content || '';
}

async function enhanceWithLlm(baseResult) {
  const prompt = buildLlmPrompt(baseResult);
  let rawText = '';
  let modelUsed = ACTIVE_MODEL;
  let fellBackFrom = null;

  if (ACTIVE_PROVIDER === 'gemini') {
    const out = await callGemini(prompt);
    rawText = out.text;
    modelUsed = out.modelUsed;
    fellBackFrom = out.fellBackFrom;
  } else {
    rawText = await callOpenAiCompatible(prompt);
  }

  const parsed = AiEnhancementSchema.parse(parseJsonSafely(rawText));

  const existingTitles = new Set(baseResult.requirements.map((r) => r.title.toLowerCase()));
  const extraReqsRaw = parsed.additionalRequirements
    .filter((r) => !existingTitles.has(r.title.toLowerCase()))
    .map((r, idx) => ({
      id: `REQ-AI-${String(idx + 1).padStart(2, '0')}`,
      title: r.title,
      description: `AI-surfaced phrase: "${r.sourceQuote}"`,
      category: r.category,
      status: r.status,
      sourceQuote: r.sourceQuote,
      quoteStart: null,
      quoteEnd: null,
      evidenceVerified: false,
      vagueTerms: [],
      rationale: `${r.rationale} (AI-suggested, audited by BriefReady L3 evidence guard)`,
    }));

  // Layer 3 strict verbatim quote verifier on ALL AI requirement suggestions
  const verifiedExtras = engine.verifyRequirementsEvidence(
    baseResult.originalRequest,
    extraReqsRaw,
  );
  const downgradedCount = verifiedExtras.filter((r) => !r.evidenceVerified).length;

  // Layer 3 verbatim quote verifier on AI contradiction suggestions (drop any unverified quote!)
  const existingConflictTitles = new Set(
    baseResult.contradictions.map((c) => c.title.toLowerCase()),
  );
  const verifiedAiContradictions = [];
  for (const c of parsed.additionalContradictions || []) {
    if (existingConflictTitles.has(c.title.toLowerCase())) continue;
    const hitA = engine.locateQuote(baseResult.originalRequest, c.quoteA);
    const hitB = engine.locateQuote(baseResult.originalRequest, c.quoteB);
    if (!hitA || !hitB) continue;
    verifiedAiContradictions.push({
      id: `CNF-AI-${String(verifiedAiContradictions.length + 1).padStart(2, '0')}`,
      title: c.title,
      severity: c.severity,
      explanation: `${c.explanation} (AI-detected, both quotes verified verbatim)`,
      quoteA: hitA.exact,
      quoteB: hitB.exact,
      quoteAStart: hitA.start,
      quoteAEnd: hitA.end,
      quoteBStart: hitB.start,
      quoteBEnd: hitB.end,
      resolutionQuestion: c.resolutionQuestion,
    });
  }

  const mergedRequirements = [...baseResult.requirements, ...verifiedExtras];
  const mergedContradictions = [...baseResult.contradictions, ...verifiedAiContradictions];
  const existingQuestions = new Set(
    baseResult.questions.map((q) => q.question.toLowerCase().trim()),
  );
  const extraQuestions = parsed.additionalQuestions
    .filter((q) => !existingQuestions.has(q.question.toLowerCase().trim()))
    .map((q, idx) => ({
      id: `Q-AI-${String(idx + 1).padStart(2, '0')}`,
      priority: q.priority,
      category: q.category,
      question: q.question,
      whyItMatters: q.whyItMatters,
      linkedIds: [],
      selected: true,
    }));

  const mergedQuestions = [...baseResult.questions, ...extraQuestions].slice(0, 14);

  // Full downstream sync: recalculates Clarity Score, DoD, Brief, Checklist, Layers & KPIs!
  const recalculated = engine.recalculateAnalysis(
    baseResult,
    mergedRequirements,
    mergedContradictions,
    mergedQuestions,
  );

  return {
    ...recalculated,
    engineMode: ACTIVE_PROVIDER === 'gemini' ? 'hybrid-gemini' : 'hybrid-openai',
    engineNote: `Hybrid mode (${ACTIVE_PROVIDER}: ${modelUsed}${fellBackFrom ? `, fallback from ${fellBackFrom}` : ''}) + L3 quote guard. Added ${verifiedExtras.length} AI requirement(s)${verifiedAiContradictions.length > 0 ? `, ${verifiedAiContradictions.length} conflict(s)` : ''}${downgradedCount > 0 ? ` (${downgradedCount} downgraded as unverified)` : ''} and ${extraQuestions.length} question(s).`,
    aiWarning:
      downgradedCount > 0
        ? `${downgradedCount} AI-suggested item(s) could not be matched verbatim in your request and were downgraded to Unclear.`
        : fellBackFrom
          ? `Primary model ${fellBackFrom} was temporarily busy (503/timeout); analysis completed live using ${modelUsed} with L3 verbatim quote verification.`
          : null,
  };
}

function readStoredBriefs() {
  try {
    if (!fs.existsSync(DATA_PATH)) return [];
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Warning: could not parse stored briefs JSON; starting empty:', err?.message);
    return [];
  }
}

function writeStoredBriefs(items) {
  const dir = path.dirname(DATA_PATH);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${DATA_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(items.slice(0, 50), null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_PATH);
}

// Routes
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'briefready-api',
    llmConfigured: Boolean(ACTIVE_PROVIDER),
    provider: ACTIVE_PROVIDER,
    geminiConfigured: ACTIVE_PROVIDER === 'gemini',
    model: ACTIVE_MODEL,
    persistence: 'server-json',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', rateLimit, async (req, res) => {
  const parsed = AnalyzeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid request payload.',
      details: formatZodIssues(parsed.error),
    });
    return;
  }

  try {
    const base = engine.analyzeRequest(parsed.data.request);
    if (parsed.data.useAi) {
      if (!ACTIVE_PROVIDER) {
        res.json({
          ...base,
          aiWarning:
            'No LLM API key is configured on the server (set GEMINI_API_KEY or OPENAI_API_KEY in .env). Returned deterministic 6-layer rule analysis.',
        });
        return;
      }
      try {
        const enhanced = await enhanceWithLlm(base);
        res.json(enhanced);
        return;
      } catch (err) {
        console.warn('LLM enhancement failed:', err?.message);
        res.json({
          ...base,
          aiWarning:
            'The configured LLM service could not complete enhancement (timeout, rate limit, or invalid schema). Showing verified deterministic 6-layer rule analysis instead — no results were fabricated.',
        });
        return;
      }
    }
    res.json(base);
  } catch (err) {
    console.error('Analysis error:', err?.message);
    res.status(500).json({ error: 'Unable to analyse project request. Please try again.' });
  }
});

app.post('/api/diff', rateLimit, (req, res) => {
  const parsed = DiffBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid change-impact payload.',
      details: formatZodIssues(parsed.error),
    });
    return;
  }

  try {
    const report = engine.compareRequests(parsed.data.baseline, parsed.data.revisedRequest);
    res.json(report);
  } catch (err) {
    console.error('Diff error:', err?.message);
    res.status(500).json({ error: 'Unable to compare project requests.' });
  }
});

app.get('/api/briefs', (_req, res) => {
  res.json({ briefs: readStoredBriefs() });
});

app.get('/api/briefs/:id', (req, res) => {
  const { id } = req.params;
  if (!/^BR-[A-Z0-9-]+$/i.test(id)) {
    res.status(400).json({ error: 'Invalid brief ID.' });
    return;
  }
  const found = readStoredBriefs().find((b) => b.id === id);
  if (!found) {
    res.status(404).json({ error: 'Saved brief not found.' });
    return;
  }
  res.json({ brief: found });
});

app.post('/api/briefs', (req, res) => {
  const parsed = SavedBriefBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid brief record payload.',
      details: formatZodIssues(parsed.error),
    });
    return;
  }
  try {
    const existing = readStoredBriefs().filter((b) => b.id !== parsed.data.id);
    const next = [{ ...parsed.data, savedAt: new Date().toISOString() }, ...existing];
    writeStoredBriefs(next);
    res.status(201).json({ ok: true, id: parsed.data.id });
  } catch (err) {
    console.error('Persistence write error:', err?.message);
    res.status(500).json({ error: 'Failed to save brief on server.' });
  }
});

app.delete('/api/briefs/:id', (req, res) => {
  const { id } = req.params;
  if (!/^BR-[A-Z0-9-]+$/i.test(id)) {
    res.status(400).json({ error: 'Invalid brief ID.' });
    return;
  }
  try {
    const next = readStoredBriefs().filter((b) => b.id !== id);
    writeStoredBriefs(next);
    res.json({ ok: true });
  } catch (err) {
    console.error('Persistence delete error:', err?.message);
    res.status(500).json({ error: 'Failed to delete brief on server.' });
  }
});

// Favicon safeguard (inline SVG favicon is also embedded in index.html)
app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

// Explicit JSON 404 for unknown API endpoints
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built frontend in production (relative root avoids dotfile rejections on ancestor dirs like .gemini)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile('index.html', { root: DIST_DIR }, (err) => {
      if (err && !res.headersSent) {
        console.warn('Static index fallback warning:', err?.message);
        res.status(404).send('Not Found');
      }
    });
  });
}

// Catch malformed JSON bodies & unexpected errors cleanly (never leak stack trace)
app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  if (err && err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload exceeds 256 KB limit.' });
    return;
  }
  console.error('Unhandled server error:', err?.message);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

app.listen(PORT, HOST, () => {
  console.log(
    `BriefReady API running at http://${HOST}:${PORT} (LLM: ${
      ACTIVE_PROVIDER ? `${ACTIVE_PROVIDER} · ${ACTIVE_MODEL}` : 'not configured — deterministic mode'
    })`,
  );
});
