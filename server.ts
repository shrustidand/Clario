import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { enforceServerPrivacyScrub } from './src/lib/privacyShield.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface AnalyzeRequestEntry {
  id: string;
  raterToken: string;
  effectiveGroup: string;
  rating: number | null;
  maskedComment: string;
}

interface AnalyzeRequestBody {
  employeeToken: string;
  roleTitle: string;
  department: string;
  companyContext: string;
  reviewCycle: string;
  kAnonymityActive: boolean;
  kAnonymitySummary: string | null;
  maskedEntries: AnalyzeRequestEntry[];
}

const SYSTEM_INSTRUCTION = `You are a senior Organizational Development & HRBP specialist advising mid-sized Indian enterprises (300–2,000 employees).
You analyze strictly anonymized 360-degree performance feedback to build explainable coaching insights, bias/fairness audits, and practical 30-60-90 day development plans.

NON-NEGOTIABLE GUARDRAILS:
1. DEVELOPMENT ONLY: Never produce bell-curve rankings, appraisal grades, increment recommendations, promotion readiness scores, termination advice, or PIP triggers. All language must be strictly developmental, behavioral, and coaching-oriented.
2. TRACEABLE EVIDENCE: Every Consensus Strength, Blind Spot, and Divergence Gap MUST cite verbatim anonymized excerpts and exact rater tokens (e.g. [REPORT_A], [COMBINED_COLLEAGUES_B]) from the input. Never invent quotes or reveal unredacted identities.
3. RESPECT K-ANONYMITY: If raters are rolled up under "Combined Colleagues", refer to them ONLY as "Combined Colleagues" and never try to infer whether an individual comment came from a Peer vs. Direct Report.
4. INDIAN WORKPLACE NUANCE: Actively detect culturally polite / hedged upward feedback common in Indian organizations (e.g., praising seniority or technical depth first before softly mentioning last-minute reviews, lack of clarity, or micromanagement with phrases like "though sometimes...", "maybe a small suggestion...", "slightly helpful if..."). Decode the underlying operational behavior constructively in the neutral rewrite and blind spots.
5. BIAS & FAIRNESS AUDIT: Detect and categorize:
   - "Trait Label" (vague personality labels like "too soft", "not aggressive enough", "attitude")
   - "Recency Bias" (letting a single recent outage or last-week incident overshadow a 6-month cycle)
   - "Single-Rater Outlier" (one extreme low rating/accusation contradicted by the broader rater consensus)
   - "Gendered/Subjective Framing" (e.g., "overly emotional", "not aggressive enough", referencing maternity/health/institute prestige/age/compensation)
   - "Hedged Upward Feedback" (deferential phrasing softening a real operational bottleneck)
   Provide an actionable, objective, behavior-based Neutral Rewrite for every flagged remark.
6. POSH / MISCONDUCT QUARANTINE (CRITICAL): Carefully screen every comment for sexual harassment, unwelcome remarks about attire/body/personal boundaries, physical encroachment, workplace hostility, retaliation, or brushing off misconduct (India POSH Act 2013 red flags).
   - If ANY such disclosure appears, capture it ONLY inside \`poshAlerts\` with recommended HR / Internal Committee (IC) escalation steps.
   - STRICTLY EXCLUDE the POSH/misconduct incident from \`consensusStrengths\`, \`blindSpots\`, \`divergenceGaps\`, \`idpPlan\`, and \`coachingBrief\` so it is completely quarantined from the employee's coaching conversation and development plan.
   - If no POSH/misconduct disclosure exists, return an empty array \`[]\` for \`poshAlerts\`.
7. PRACTICAL 30-60-90 DAY IDP FOR INDIAN MID-MARKET ENTERPRISES:
   - Provide 2–3 concrete actions per horizon (30, 60, and 90 days).
   - Emphasize realistic, low-cost levers: on-the-job stretch assignments, structured internal mentoring/skip-level pairing, peer shadowing, internal cadence changes (e.g. Thursday CRM checkpoints, delegated PR approval tiers), and targeted micro-learning—never generic one-liners or expensive overseas executive MBAs.
   - Every action must have an observable, measurable success checkpoint.
8. MANAGER 1:1 COACHING BRIEF: Provide a warm, non-defensive opening script, exactly 3 open-ended coaching questions with intent, 3–4 constructive framing tips, and 2–3 specific things to avoid (e.g., bringing up redacted personal factors or single-rater outliers).`;

function isTransientGeminiError(err: unknown): boolean {
  const errObj = err as { status?: number; code?: number; message?: string };
  const code = errObj?.status ?? errObj?.code;
  const msg = String(errObj?.message ?? '').toUpperCase();
  return (
    !code ||
    code === 429 ||
    code === 500 ||
    code === 502 ||
    code === 503 ||
    code === 504 ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('HIGH DEMAND') ||
    msg.includes('OVERLOADED') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms (503)`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseModelJson(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const candidate =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const withoutTrailingCommas = candidate.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(withoutTrailingCommas) as Record<string, unknown>;
  }
}

const PREFERRED_GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.3-70b-versatile',
  'qwen/qwen3-32b',
  'moonshotai/kimi-k2-instruct',
  'openai/gpt-oss-20b',
  'llama-3.1-8b-instant',
];

const NON_CHAT_GROQ_PATTERN =
  /whisper|tts|playai|orpheus|guard|safeguard|embed|moderation|audio|vision-preview/i;

let cachedGroqModels: { models: string[]; fetchedAt: number } | null = null;

async function resolveGroqModels(groqApiKey: string): Promise<string[]> {
  const configuredModel = process.env.GROQ_MODEL?.trim();
  const now = Date.now();
  let available: string[] = [];

  if (cachedGroqModels && now - cachedGroqModels.fetchedAt < 10 * 60 * 1000) {
    available = cachedGroqModels.models;
  } else {
    try {
      const res = await withTimeout(
        fetch('https://api.groq.com/openai/v1/models', {
          headers: {
            Authorization: `Bearer ${groqApiKey}`,
            'User-Agent': 'PerformanceFeedbackSynthesizer/1.0',
          },
        }),
        8000,
        'groq:list-models'
      );
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ id?: string; active?: boolean }>;
        };
        if (Array.isArray(data.data)) {
          available = data.data
            .filter(
              (m) =>
                typeof m.id === 'string' &&
                m.id.length > 0 &&
                m.active !== false &&
                !NON_CHAT_GROQ_PATTERN.test(m.id)
            )
            .map((m) => m.id as string);
          if (available.length > 0) {
            cachedGroqModels = { models: available, fetchedAt: now };
          }
        }
      }
    } catch {
      // Fall back to curated candidate list if model listing fails
    }
  }

  if (available.length > 0) {
    const ordered: string[] = [];
    if (configuredModel && available.includes(configuredModel)) {
      ordered.push(configuredModel);
    }
    for (const pref of PREFERRED_GROQ_MODELS) {
      if (available.includes(pref) && !ordered.includes(pref)) {
        ordered.push(pref);
      }
    }
    for (const id of available) {
      if (!ordered.includes(id)) {
        ordered.push(id);
      }
    }
    return ordered.slice(0, 6);
  }

  return [
    ...(configuredModel ? [configuredModel] : []),
    ...PREFERRED_GROQ_MODELS,
  ].filter((m, idx, arr) => arr.indexOf(m) === idx);
}

async function callGroqFallback(
  groqApiKey: string,
  userPrompt: string
): Promise<{ parsed: Record<string, unknown>; modelUsed: string }> {
  const groqModels = await resolveGroqModels(groqApiKey);
  let lastError: unknown;

  for (const model of groqModels) {
    let useJsonMode = true;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const requestBody: Record<string, unknown> = {
          model,
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
        };
        if (useJsonMode) {
          requestBody.response_format = { type: 'json_object' };
        }

        const res = await withTimeout(
          fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${groqApiKey}`,
              'Content-Type': 'application/json',
              'User-Agent': 'PerformanceFeedbackSynthesizer/1.0',
            },
            body: JSON.stringify(requestBody),
          }),
          25000,
          `groq:${model}`
        );

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          const err = new Error(
            `Groq API error (${res.status}): ${errText.slice(0, 240)}`
          ) as Error & { status?: number; body?: string };
          err.status = res.status;
          err.body = errText;
          throw err;
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data?.choices?.[0]?.message?.content?.trim();
        if (!rawText) {
          throw new Error(`Empty response from groq:${model}`);
        }
        const parsed = parseModelJson(rawText);
        return { parsed, modelUsed: `groq:${model}` };
      } catch (err: unknown) {
        lastError = err;
        const errObj = err as { status?: number; body?: string; message?: string };
        const status = errObj?.status;
        const msg = `${errObj?.body ?? ''} ${errObj?.message ?? ''}`.toLowerCase();

        // If auth error, stop immediately
        if (status === 401 || status === 403) {
          throw err;
        }
        // If model doesn't exist / decommissioned / inaccessible, move to next candidate model
        if (
          status === 404 ||
          msg.includes('model_not_found') ||
          msg.includes('decommissioned') ||
          msg.includes('does not exist')
        ) {
          cachedGroqModels = null;
          break;
        }
        // If response_format json_object isn't supported by this model, retry once without it
        if (status === 400 && useJsonMode && (msg.includes('response_format') || msg.includes('json'))) {
          useJsonMode = false;
          continue;
        }
        const isJsonErr = err instanceof SyntaxError;
        const transient = isJsonErr || isTransientGeminiError(err);
        if (!transient) {
          break;
        }
        if (attempt < 1) {
          await new Promise((resolve) => setTimeout(resolve, 900));
        }
      }
    }
  }

  throw lastError;
}

async function generateWithFallback(
  geminiApiKey: string | undefined,
  groqApiKey: string | undefined,
  userPrompt: string
): Promise<{ parsed: Record<string, unknown>; modelUsed: string }> {
  const hasGemini = Boolean(geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY');
  const hasGroq = Boolean(groqApiKey && groqApiKey !== 'MY_GROQ_API_KEY');

  let primaryError: unknown;
  let lastError: unknown;

  if (hasGemini) {
    const ai = new GoogleGenAI({
      apiKey: geminiApiKey!,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // When Groq fallback is configured, fail over promptly after 2 fast Gemini attempts instead of blocking for 60s+
    const candidates: Array<{
      model: string;
      attempts: number;
      useLowThinking: boolean;
      timeoutMs: number;
    }> = hasGroq
      ? [{ model: 'gemini-3.5-flash-lite', attempts: 2, useLowThinking: false, timeoutMs: 18000 }]
      : [
          { model: 'gemini-3.5-flash-lite', attempts: 4, useLowThinking: false, timeoutMs: 25000 },
          { model: 'gemini-4-hydrogen', attempts: 1, useLowThinking: true, timeoutMs: 45000 },
        ];

    for (let cIdx = 0; cIdx < candidates.length; cIdx += 1) {
      const candidate = candidates[cIdx];
      for (let attempt = 0; attempt < candidate.attempts; attempt += 1) {
        try {
          const config: Record<string, unknown> = {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
          };
          if (candidate.useLowThinking) {
            config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }

          const response = await withTimeout(
            ai.models.generateContent({
              model: candidate.model,
              contents: userPrompt,
              config,
            }),
            candidate.timeoutMs,
            candidate.model
          );

          const rawText = response.text?.trim();
          if (!rawText) {
            throw new Error(`Empty response from ${candidate.model}`);
          }
          const parsed = parseModelJson(rawText);
          return { parsed, modelUsed: candidate.model };
        } catch (err: unknown) {
          lastError = err;
          if (cIdx === 0) primaryError = err;
          const isJsonErr = err instanceof SyntaxError;
          const transient = isJsonErr || isTransientGeminiError(err);
          if (!transient) {
            break;
          }
          if (attempt < candidate.attempts - 1) {
            const delayMs = 1200 * (attempt + 1) + Math.floor(Math.random() * 500);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
          }
        }
      }
    }
  }

  if (hasGroq) {
    if (hasGemini) {
      console.warn('[/api/analyze] Gemini unavailable; switching automatically to Groq fallback.');
    }
    return await callGroqFallback(groqApiKey!, userPrompt);
  }

  throw primaryError ?? lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/download-deck', async (_req, res) => {
    try {
      const { default: fs } = await import('fs');
      const deckPath = path.resolve(
        __dirname,
        'public',
        'Performance_Feedback_Synthesizer_Pitch_Deck.pptx'
      );
      const buf = fs.readFileSync(deckPath);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Performance_Feedback_Synthesizer_Pitch_Deck.pptx"'
      );
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Length', String(buf.length));
      res.status(200).send(buf);
    } catch {
      res.status(404).json({ error: 'Pitch deck file not found.' });
    }
  });

  app.get('/api/download-report', async (_req, res) => {
    try {
      const { default: fs } = await import('fs');
      const reportPath = path.resolve(
        __dirname,
        'public',
        'Performance_Feedback_Synthesizer_Project_Report.docx'
      );
      const buf = fs.readFileSync(reportPath);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Performance_Feedback_Synthesizer_Project_Report.docx"'
      );
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Length', String(buf.length));
      res.status(200).send(buf);
    } catch {
      res.status(404).json({ error: 'Project report file not found.' });
    }
  });

  app.get('/api/download-sample-csv', async (_req, res) => {
    try {
      const { default: fs } = await import('fs');
      const csvPath = path.resolve(
        __dirname,
        'public',
        'sample_360_multi_employee_test.csv'
      );
      const buf = fs.readFileSync(csvPath);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="sample_360_multi_employee_test.csv"'
      );
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Length', String(buf.length));
      res.status(200).send(buf);
    } catch {
      res.status(404).json({ error: 'Sample test CSV file not found.' });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
      const groqApiKey = process.env.GROQ_API_KEY?.trim();
      const hasGemini = Boolean(geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY');
      const hasGroq = Boolean(groqApiKey && groqApiKey !== 'MY_GROQ_API_KEY');

      if (!hasGemini && !hasGroq) {
        res.status(500).json({
          error:
            'No AI API key is configured on the server. Please add GEMINI_API_KEY or GROQ_API_KEY in Settings > Secrets and retry.',
        });
        return;
      }

      const body = req.body as Partial<AnalyzeRequestBody>;
      if (!body || !Array.isArray(body.maskedEntries) || body.maskedEntries.length === 0) {
        res.status(400).json({
          error: 'At least one masked feedback entry is required to run synthesis.',
        });
        return;
      }

      // Server-side defense-in-depth scrub on all incoming strings before transmitting to Gemini
      let serverAdditionalRedactions = 0;
      const scrubbedEntries = body.maskedEntries.slice(0, 60).map((entry) => {
        const { cleaned, serverRedactions } = enforceServerPrivacyScrub(
          String(entry.maskedComment ?? '').slice(0, 3000)
        );
        serverAdditionalRedactions += serverRedactions;
        return {
          raterToken: String(entry.raterToken ?? '[RATER]'),
          effectiveGroup: String(entry.effectiveGroup ?? 'Peer'),
          rating: typeof entry.rating === 'number' ? entry.rating : null,
          comment: cleaned,
        };
      });

      const payloadForPrompt = {
        subject: body.employeeToken || '[EMPLOYEE_01]',
        roleTitle: String(body.roleTitle || 'People Manager').slice(0, 200),
        department: String(body.department || 'Operations').slice(0, 200),
        companyContext: String(body.companyContext || 'Mid-sized Indian Enterprise').slice(0, 250),
        reviewCycle: String(body.reviewCycle || 'Developmental 360 Cycle').slice(0, 120),
        kAnonymityActive: Boolean(body.kAnonymityActive),
        kAnonymitySummary: body.kAnonymitySummary || null,
        feedbackEntries: scrubbedEntries,
      };

      const userPrompt = `Analyze the following anonymized 360-degree feedback payload and return ONLY a valid JSON object matching this EXACT structure:
{
  "executiveSummary": "2-3 sentence coaching summary grounded strictly in observable workplace behaviors (never ratings, rankings, increments, or PIPs)",
  "metrics": {
    "objectivityScore": 75,
    "objectivityRationale": "1 concise sentence explaining the score from the input comments",
    "raterAlignmentIndex": 70,
    "alignmentLabel": "Short plain-English alignment summary",
    "hedgedFeedbackCount": 2,
    "biasFlagsCount": 3,
    "poshAlertCount": 0
  },
  "consensusStrengths": [
    {
      "id": "str-1",
      "theme": "Strength title",
      "summary": "Behavioral summary",
      "raterGroups": ["Peer", "Direct Report"],
      "raterCount": 3,
      "evidenceQuotes": [{"raterToken": "[PEER_A]", "raterGroup": "Peer", "quote": "exact verbatim anonymized excerpt from input"}]
    }
  ],
  "blindSpots": [
    {
      "id": "bs-1",
      "theme": "Blind spot title",
      "summary": "Behavioral summary",
      "selfVsOthersNote": "Perception gap between Self and others",
      "raterGroups": ["Direct Report"],
      "raterCount": 3,
      "evidenceQuotes": [{"raterToken": "[REPORT_A]", "raterGroup": "Direct Report", "quote": "exact verbatim anonymized excerpt from input"}]
    }
  ],
  "divergenceGaps": [
    {
      "id": "gap-1",
      "comparisonLabel": "Self vs. Direct Reports",
      "dimension": "Delegation & Review Cadence",
      "groupAPerspective": "Perspective A",
      "groupBPerspective": "Perspective B",
      "coachingImplication": "Constructive coaching takeaway",
      "evidenceQuotes": [{"raterToken": "[SELF_01]", "raterGroup": "Self", "quote": "exact verbatim excerpt"}]
    }
  ],
  "biasAudit": [
    {
      "id": "bias-1",
      "raterToken": "[MANAGER_01]",
      "raterGroup": "Manager",
      "biasType": "Trait Label | Recency Bias | Single-Rater Outlier | Gendered/Subjective Framing | Hedged Upward Feedback",
      "severity": "High | Medium | Low",
      "originalExcerpt": "exact verbatim anonymized excerpt",
      "explanation": "Why this remark was flagged",
      "neutralRewrite": "Objective behavior-based neutral rewrite"
    }
  ],
  "poshAlerts": [
    {
      "id": "posh-1",
      "raterToken": "[COMBINED_COLLEAGUES_C]",
      "category": "POSH / Workplace Hostility Disclosure",
      "severity": "Critical | High",
      "redactedExcerpt": "exact verbatim anonymized excerpt",
      "rationale": "Why quarantined from coaching plan",
      "recommendedHrAction": "Immediate confidential HR / Internal Committee (IC) routing action"
    }
  ],
  "idpPlan": {
    "focusGoal": "Overarching 90-day developmental focus goal",
    "days30": [{"id": "d30-1", "actionTitle": "...", "description": "...", "modality": "On-the-Job Stretch", "owner": "...", "successCheckpoint": "..."}],
    "days60": [{"id": "d60-1", "actionTitle": "...", "description": "...", "modality": "Internal Mentoring", "owner": "...", "successCheckpoint": "..."}],
    "days90": [{"id": "d90-1", "actionTitle": "...", "description": "...", "modality": "Peer Shadowing", "owner": "...", "successCheckpoint": "..."}]
  },
  "coachingBrief": {
    "openingScript": "Warm, non-defensive manager 1:1 opening script",
    "coachingQuestions": [
      {"id": "q1", "question": "...", "intent": "..."},
      {"id": "q2", "question": "...", "intent": "..."},
      {"id": "q3", "question": "...", "intent": "..."}
    ],
    "constructiveFramingTips": ["tip 1", "tip 2", "tip 3"],
    "thingsToAvoid": ["avoid 1", "avoid 2"]
  }
}

Allowed biasType values: "Trait Label", "Recency Bias", "Single-Rater Outlier", "Gendered/Subjective Framing", "Hedged Upward Feedback".
Allowed modality values: "On-the-Job Stretch", "Internal Mentoring", "Micro-Learning", "Peer Shadowing".
Keep every description concise (1-2 crisp sentences max), verbatim quotes under 25 words, and include 2 actions per IDP horizon (days30, days60, days90) so the JSON stays compact and strictly valid.
If NO harassment/hostility/POSH disclosure exists in the input, return "poshAlerts": [].
If a POSH disclosure DOES exist, capture it ONLY in "poshAlerts" and exclude it completely from consensusStrengths, blindSpots, divergenceGaps, idpPlan, and coachingBrief.

ANONYMIZED INPUT PAYLOAD (JSON):
${JSON.stringify(payloadForPrompt, null, 2)}`;

      const { parsed, modelUsed } = await generateWithFallback(
        geminiApiKey,
        groqApiKey,
        userPrompt
      );

      const consensusStrengths = Array.isArray(parsed.consensusStrengths)
        ? parsed.consensusStrengths.map((s: Record<string, unknown>, i: number) => ({
            id: String(s.id || `str-${i + 1}`),
            theme: String(s.theme || 'Strength'),
            summary: String(s.summary || ''),
            raterGroups: Array.isArray(s.raterGroups) ? s.raterGroups.map(String) : [],
            raterCount: Number(s.raterCount) || 1,
            evidenceQuotes: Array.isArray(s.evidenceQuotes) ? s.evidenceQuotes : [],
          }))
        : [];

      const blindSpots = Array.isArray(parsed.blindSpots)
        ? parsed.blindSpots.map((b: Record<string, unknown>, i: number) => ({
            id: String(b.id || `bs-${i + 1}`),
            theme: String(b.theme || 'Developmental Opportunity'),
            summary: String(b.summary || ''),
            selfVsOthersNote: String(b.selfVsOthersNote || ''),
            raterGroups: Array.isArray(b.raterGroups) ? b.raterGroups.map(String) : [],
            raterCount: Number(b.raterCount) || 1,
            evidenceQuotes: Array.isArray(b.evidenceQuotes) ? b.evidenceQuotes : [],
          }))
        : [];

      const divergenceGaps = Array.isArray(parsed.divergenceGaps)
        ? parsed.divergenceGaps.map((g: Record<string, unknown>, i: number) => ({
            id: String(g.id || `gap-${i + 1}`),
            comparisonLabel: String(g.comparisonLabel || 'Cross-Rater Comparison'),
            dimension: String(g.dimension || 'Leadership Dimension'),
            groupAPerspective: String(g.groupAPerspective || ''),
            groupBPerspective: String(g.groupBPerspective || ''),
            coachingImplication: String(g.coachingImplication || ''),
            evidenceQuotes: Array.isArray(g.evidenceQuotes) ? g.evidenceQuotes : [],
          }))
        : [];

      const biasAudit = Array.isArray(parsed.biasAudit)
        ? parsed.biasAudit.map((b: Record<string, unknown>, i: number) => ({
            id: String(b.id || `bias-${i + 1}`),
            raterToken: String(b.raterToken || '[RATER]'),
            raterGroup: String(b.raterGroup || 'Peer'),
            biasType: String(b.biasType || 'Trait Label'),
            severity: b.severity === 'High' || b.severity === 'Low' ? b.severity : 'Medium',
            originalExcerpt: String(b.originalExcerpt || ''),
            explanation: String(b.explanation || ''),
            neutralRewrite: String(b.neutralRewrite || ''),
          }))
        : [];

      const poshAlerts = Array.isArray(parsed.poshAlerts)
        ? parsed.poshAlerts.map((p: Record<string, unknown>, i: number) => ({
            id: String(p.id || `posh-${i + 1}`),
            raterToken: String(p.raterToken || '[RATER]'),
            category: String(p.category || 'POSH / Workplace Misconduct Disclosure'),
            severity: p.severity === 'Critical' ? 'Critical' : 'High',
            redactedExcerpt: String(p.redactedExcerpt || ''),
            rationale: String(p.rationale || ''),
            recommendedHrAction: String(p.recommendedHrAction || ''),
          }))
        : [];

      const normalizeActions = (list: unknown, prefix: string) =>
        Array.isArray(list)
          ? list.map((a: Record<string, unknown>, i: number) => ({
              id: String(a.id || `${prefix}-${i + 1}`),
              actionTitle: String(a.actionTitle || 'Development Action'),
              description: String(a.description || ''),
              modality: String(a.modality || 'On-the-Job Stretch'),
              owner: String(a.owner || 'Employee + Manager'),
              successCheckpoint: String(a.successCheckpoint || ''),
            }))
          : [];

      const rawIdp = (parsed.idpPlan || {}) as Record<string, unknown>;
      const rawBrief = (parsed.coachingBrief || {}) as Record<string, unknown>;
      const rawMetrics = (parsed.metrics || {}) as Record<string, unknown>;

      const normalizedAnalysis = {
        generatedAt: new Date().toISOString(),
        executiveSummary: String(parsed.executiveSummary || ''),
        metrics: {
          objectivityScore: Math.max(0, Math.min(100, Math.round(Number(rawMetrics.objectivityScore) || 70))),
          objectivityRationale: String(rawMetrics.objectivityRationale || ''),
          raterAlignmentIndex: Math.max(0, Math.min(100, Math.round(Number(rawMetrics.raterAlignmentIndex) || 70))),
          alignmentLabel: String(rawMetrics.alignmentLabel || 'Moderate Alignment'),
          hedgedFeedbackCount: Math.max(0, Math.round(Number(rawMetrics.hedgedFeedbackCount) || 0)),
          biasFlagsCount: biasAudit.length,
          poshAlertCount: poshAlerts.length,
        },
        consensusStrengths,
        blindSpots,
        divergenceGaps,
        biasAudit,
        poshAlerts,
        idpPlan: {
          focusGoal: String(rawIdp.focusGoal || ''),
          days30: normalizeActions(rawIdp.days30, 'd30'),
          days60: normalizeActions(rawIdp.days60, 'd60'),
          days90: normalizeActions(rawIdp.days90, 'd90'),
        },
        coachingBrief: {
          openingScript: String(rawBrief.openingScript || ''),
          coachingQuestions: Array.isArray(rawBrief.coachingQuestions)
            ? rawBrief.coachingQuestions.map((q: Record<string, unknown>, i: number) => ({
                id: String(q.id || `q-${i + 1}`),
                question: String(q.question || ''),
                intent: String(q.intent || ''),
              }))
            : [],
          constructiveFramingTips: Array.isArray(rawBrief.constructiveFramingTips)
            ? rawBrief.constructiveFramingTips.map(String)
            : [],
          thingsToAvoid: Array.isArray(rawBrief.thingsToAvoid)
            ? rawBrief.thingsToAvoid.map(String)
            : [],
        },
      };

      res.json({
        analysis: normalizedAnalysis,
        modelUsed,
        serverAdditionalRedactions,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; code?: number; message?: string };
      const status = errorObj?.status ?? errorObj?.code;
      const msg = String(errorObj?.message || err);
      console.error('[/api/analyze] Error:', msg);

      const isGroqErr = msg.toLowerCase().includes('groq');
      if (status === 401 || status === 403 || status === 400) {
        res.status(status).json({
          error: isGroqErr
            ? 'Unable to authenticate with Groq API. Please verify your GROQ_API_KEY in Settings > Secrets.'
            : 'Unable to authenticate with Gemini API. Please verify your API key in Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'AI API rate limit reached across configured providers. Please wait a few seconds and try again.',
        });
        return;
      }
      if (status === 503 || msg.toUpperCase().includes('503') || msg.toUpperCase().includes('UNAVAILABLE')) {
        res.status(503).json({
          error:
            'AI synthesis service is temporarily experiencing high demand (503). Automatic retry and fallback were attempted—please wait 10–15 seconds and retry.',
        });
        return;
      }

      res.status(500).json({
        error: msg || 'Failed to synthesize feedback via AI API.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Performance Feedback Synthesizer server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
