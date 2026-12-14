import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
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

const evidenceQuoteSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    raterToken: { type: Type.STRING, description: 'Exact anonymized rater token from input, e.g. [REPORT_A]' },
    raterGroup: { type: Type.STRING, description: 'Effective rater group, e.g. Direct Report or Combined Colleagues' },
    quote: { type: Type.STRING, description: 'Verbatim short anonymized excerpt from the masked input supporting this point' },
  },
  required: ['raterToken', 'raterGroup', 'quote'],
};

const analysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: 'Concise 2-3 sentence coaching-oriented synthesis grounded strictly in observable workplace behaviors. Never mention ratings, rankings, increments, promotions, or PIPs.',
    },
    metrics: {
      type: Type.OBJECT,
      properties: {
        objectivityScore: {
          type: Type.INTEGER,
          description: '0-100 integer measuring what share of the feedback corpus describes observable behaviors vs vague personality traits, bias, or recency anecdotes.',
        },
        objectivityRationale: {
          type: Type.STRING,
          description: 'One concise sentence explaining how the objectivity score was calculated from the input comments.',
        },
        raterAlignmentIndex: {
          type: Type.INTEGER,
          description: '0-100 integer measuring thematic and rating alignment across rater groups.',
        },
        alignmentLabel: {
          type: Type.STRING,
          description: 'Short plain-English alignment summary, e.g. Moderate Alignment — Self vs. Direct Reports Gap.',
        },
        hedgedFeedbackCount: {
          type: Type.INTEGER,
          description: 'Count of comments containing culturally polite / hedged upward criticism.',
        },
        biasFlagsCount: {
          type: Type.INTEGER,
          description: 'Total count of items in the biasAudit array.',
        },
        poshAlertCount: {
          type: Type.INTEGER,
          description: 'Total count of items in the poshAlerts array.',
        },
      },
      required: [
        'objectivityScore',
        'objectivityRationale',
        'raterAlignmentIndex',
        'alignmentLabel',
        'hedgedFeedbackCount',
        'biasFlagsCount',
        'poshAlertCount',
      ],
    },
    consensusStrengths: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          theme: { type: Type.STRING },
          summary: { type: Type.STRING },
          raterGroups: { type: Type.ARRAY, items: { type: Type.STRING } },
          raterCount: { type: Type.INTEGER },
          evidenceQuotes: { type: Type.ARRAY, items: evidenceQuoteSchema },
        },
        required: ['id', 'theme', 'summary', 'raterGroups', 'raterCount', 'evidenceQuotes'],
      },
    },
    blindSpots: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          theme: { type: Type.STRING },
          summary: { type: Type.STRING },
          selfVsOthersNote: { type: Type.STRING },
          raterGroups: { type: Type.ARRAY, items: { type: Type.STRING } },
          raterCount: { type: Type.INTEGER },
          evidenceQuotes: { type: Type.ARRAY, items: evidenceQuoteSchema },
        },
        required: ['id', 'theme', 'summary', 'selfVsOthersNote', 'raterGroups', 'raterCount', 'evidenceQuotes'],
      },
    },
    divergenceGaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          comparisonLabel: { type: Type.STRING, description: 'e.g. Self vs. Direct Reports or Manager vs. Combined Colleagues' },
          dimension: { type: Type.STRING },
          groupAPerspective: { type: Type.STRING },
          groupBPerspective: { type: Type.STRING },
          coachingImplication: { type: Type.STRING },
          evidenceQuotes: { type: Type.ARRAY, items: evidenceQuoteSchema },
        },
        required: [
          'id',
          'comparisonLabel',
          'dimension',
          'groupAPerspective',
          'groupBPerspective',
          'coachingImplication',
          'evidenceQuotes',
        ],
      },
    },
    biasAudit: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          raterToken: { type: Type.STRING },
          raterGroup: { type: Type.STRING },
          biasType: {
            type: Type.STRING,
            enum: [
              'Trait Label',
              'Recency Bias',
              'Single-Rater Outlier',
              'Gendered/Subjective Framing',
              'Hedged Upward Feedback',
            ],
          },
          severity: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          originalExcerpt: { type: Type.STRING },
          explanation: { type: Type.STRING },
          neutralRewrite: { type: Type.STRING },
        },
        required: [
          'id',
          'raterToken',
          'raterGroup',
          'biasType',
          'severity',
          'originalExcerpt',
          'explanation',
          'neutralRewrite',
        ],
      },
    },
    poshAlerts: {
      type: Type.ARRAY,
      description: 'Harassment, unwelcome personal remarks, sexual misconduct, workplace hostility, or POSH Act (2013) red flags. MUST be empty array if none exist.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          raterToken: { type: Type.STRING },
          category: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['Critical', 'High'] },
          redactedExcerpt: { type: Type.STRING },
          rationale: { type: Type.STRING },
          recommendedHrAction: { type: Type.STRING },
        },
        required: ['id', 'raterToken', 'category', 'severity', 'redactedExcerpt', 'rationale', 'recommendedHrAction'],
      },
    },
    idpPlan: {
      type: Type.OBJECT,
      properties: {
        focusGoal: { type: Type.STRING },
        days30: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              actionTitle: { type: Type.STRING },
              description: { type: Type.STRING },
              modality: {
                type: Type.STRING,
                enum: ['On-the-Job Stretch', 'Internal Mentoring', 'Micro-Learning', 'Peer Shadowing'],
              },
              owner: { type: Type.STRING },
              successCheckpoint: { type: Type.STRING },
            },
            required: ['id', 'actionTitle', 'description', 'modality', 'owner', 'successCheckpoint'],
          },
        },
        days60: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              actionTitle: { type: Type.STRING },
              description: { type: Type.STRING },
              modality: {
                type: Type.STRING,
                enum: ['On-the-Job Stretch', 'Internal Mentoring', 'Micro-Learning', 'Peer Shadowing'],
              },
              owner: { type: Type.STRING },
              successCheckpoint: { type: Type.STRING },
            },
            required: ['id', 'actionTitle', 'description', 'modality', 'owner', 'successCheckpoint'],
          },
        },
        days90: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              actionTitle: { type: Type.STRING },
              description: { type: Type.STRING },
              modality: {
                type: Type.STRING,
                enum: ['On-the-Job Stretch', 'Internal Mentoring', 'Micro-Learning', 'Peer Shadowing'],
              },
              owner: { type: Type.STRING },
              successCheckpoint: { type: Type.STRING },
            },
            required: ['id', 'actionTitle', 'description', 'modality', 'owner', 'successCheckpoint'],
          },
        },
      },
      required: ['focusGoal', 'days30', 'days60', 'days90'],
    },
    coachingBrief: {
      type: Type.OBJECT,
      properties: {
        openingScript: { type: Type.STRING },
        coachingQuestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              question: { type: Type.STRING },
              intent: { type: Type.STRING },
            },
            required: ['id', 'question', 'intent'],
          },
        },
        constructiveFramingTips: { type: Type.ARRAY, items: { type: Type.STRING } },
        thingsToAvoid: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['openingScript', 'coachingQuestions', 'constructiveFramingTips', 'thingsToAvoid'],
    },
  },
  required: [
    'executiveSummary',
    'metrics',
    'consensusStrengths',
    'blindSpots',
    'divergenceGaps',
    'biasAudit',
    'poshAlerts',
    'idpPlan',
    'coachingBrief',
  ],
};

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

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = !status || status === 429 || status >= 500;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Please add a valid key in Settings > Secrets and retry.',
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

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const userPrompt = `Analyze the following anonymized 360-degree feedback payload and produce a complete, explainable developmental synthesis, bias & fairness audit, POSH/misconduct quarantine check, 30-60-90 day IDP, and Manager 1:1 Coaching Brief.

ANONYMIZED INPUT PAYLOAD (JSON):
${JSON.stringify(payloadForPrompt, null, 2)}

Ensure:
- Every quote in evidenceQuotes matches exact anonymized text from feedbackEntries.
- metrics.biasFlagsCount equals biasAudit.length and metrics.poshAlertCount equals poshAlerts.length.
- If any POSH / harassment / workplace hostility red flag exists, isolate it strictly in poshAlerts and keep it completely out of consensusStrengths, blindSpots, divergenceGaps, idpPlan, and coachingBrief.`;

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try running synthesis again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);

      // Sync exact counts dynamically from parsed arrays for deterministic accuracy
      const biasCount = Array.isArray(parsed.biasAudit) ? parsed.biasAudit.length : 0;
      const poshCount = Array.isArray(parsed.poshAlerts) ? parsed.poshAlerts.length : 0;
      if (parsed.metrics) {
        parsed.metrics.biasFlagsCount = biasCount;
        parsed.metrics.poshAlertCount = poshCount;
        parsed.metrics.objectivityScore = Math.max(
          0,
          Math.min(100, Math.round(Number(parsed.metrics.objectivityScore) || 0))
        );
        parsed.metrics.raterAlignmentIndex = Math.max(
          0,
          Math.min(100, Math.round(Number(parsed.metrics.raterAlignmentIndex) || 0))
        );
      }

      res.json({
        analysis: {
          ...parsed,
          generatedAt: new Date().toISOString(),
        },
        serverAdditionalRedactions,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('[/api/analyze] Error:', errorObj?.message || err);

      if (errorObj?.status === 403 || errorObj?.status === 400) {
        res.status(errorObj.status).json({
          error:
            'Unable to authenticate with Gemini API. Please verify your API key in Settings > Secrets.',
        });
        return;
      }
      if (errorObj?.status === 429) {
        res.status(429).json({
          error:
            'Gemini API rate limit reached. Please wait a moment and try again, or verify your API quota in Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({
        error: errorObj?.message || 'Failed to synthesize feedback via Gemini API.',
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
