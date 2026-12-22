import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_FOCUSES = new Set([
  'Physique & Form',
  'Meal & Macros',
  'Equipment & Space',
  'General Check-in',
]);

const ALLOWED_GOALS = new Set([
  'Fat Loss',
  'Muscle Gain',
  'Strength',
  'Mobility & Recovery',
  'Endurance',
]);

const ALLOWED_EXPERIENCES = new Set(['Beginner', 'Intermediate', 'Advanced']);

// Max ~8MB binary image payload encoded as base64
const MAX_BASE64_LENGTH = 11_000_000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'Gemini API key is not configured. Open Settings > Secrets to set GEMINI_API_KEY.',
    };
  }

  const raw = err instanceof Error ? err.message : String(err);
  const statusCode =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      message:
        'API key could not be verified. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (statusCode === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Request quota reached. Please wait a moment and try again, or check your billing tier in Settings > Secrets.',
    };
  }

  if (statusCode === 400 || raw.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message:
        'The image or check-in details could not be processed. Try a clearer JPEG, PNG, or WebP photo.',
    };
  }

  return {
    status: 502,
    message:
      'Analysis service is temporarily unavailable. Please try again shortly.',
  };
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'Concise 5-8 word summary title for this check-in report.',
    },
    detectedSubject: {
      type: 'string',
      description:
        'Short label describing what is visibly shown in the photo (e.g., Goblet squat form, Salmon quinoa meal bowl, Home dumbbell rack).',
    },
    summary: {
      type: 'string',
      description:
        'Clear, supportive 2-3 sentence overview connecting the image, goal, experience level, and user notes.',
    },
    visualObservations: {
      type: 'array',
      items: { type: 'string' },
      description:
        '3 to 5 objective, specific observations grounded strictly in what is visible in the photo.',
    },
    safety: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['Standard', 'Modify Load', 'Consult Clinician'],
          description:
            'Safety classification based on symptoms/discomfort notes and form cues.',
        },
        summary: {
          type: 'string',
          description:
            'Direct safety guidance addressing any noted discomfort, joint stress, or medical caution.',
        },
        modifications: {
          type: 'array',
          items: { type: 'string' },
          description:
            '2 to 4 concrete training or exercise modifications to stay safe.',
        },
        redFlags: {
          type: 'array',
          items: { type: 'string' },
          description:
            '2 to 4 clear warning signs when the user should stop immediately and seek medical advice.',
        },
        warmupChecklist: {
          type: 'array',
          items: { type: 'string' },
          description:
            '3 to 4 practical warm-up or mobility cues to complete before working sets.',
        },
      },
      required: [
        'status',
        'summary',
        'modifications',
        'redFlags',
        'warmupChecklist',
      ],
    },
    workoutSchedule: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day: {
            type: 'string',
            description: 'Day label such as Day 1 (Mon) or Day 2 (Wed).',
          },
          focus: {
            type: 'string',
            description:
              'Session theme such as Lower Body & Core or Upper Push & Mobility.',
          },
          durationMinutes: {
            type: 'integer',
            description: 'Estimated session duration in minutes (25-90).',
          },
          intensity: {
            type: 'string',
            description:
              'Effort target such as RPE 6-7, Moderate, or Easy Recovery.',
          },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                sets: { type: 'string' },
                reps: { type: 'string' },
                rest: { type: 'string' },
                cue: { type: 'string' },
              },
              required: ['name', 'sets', 'reps', 'rest', 'cue'],
            },
          },
        },
        required: ['day', 'focus', 'durationMinutes', 'intensity', 'exercises'],
      },
    },
    nutrition: {
      type: 'object',
      properties: {
        targets: {
          type: 'object',
          properties: {
            calories: { type: 'string', description: 'e.g. 2,000 - 2,200 kcal' },
            protein: { type: 'string', description: 'e.g. 135 - 155 g' },
            carbs: { type: 'string', description: 'e.g. 190 - 220 g' },
            fats: { type: 'string', description: 'e.g. 60 - 70 g' },
            hydration: { type: 'string', description: 'e.g. 2.5 - 3.0 L daily' },
          },
          required: ['calories', 'protein', 'carbs', 'fats', 'hydration'],
        },
        hasMealReview: {
          type: 'boolean',
          description:
            'True ONLY if the uploaded photo actually depicts food, a meal, or groceries.',
        },
        mealReviewSummary: { type: 'string' },
        mealEstimatedCalories: { type: 'string' },
        mealEstimatedProtein: { type: 'string' },
        mealEstimatedCarbs: { type: 'string' },
        mealEstimatedFats: { type: 'string' },
        mealSwaps: {
          type: 'array',
          items: { type: 'string' },
        },
        timingTips: {
          type: 'array',
          items: { type: 'string' },
          description: '2 to 4 practical meal timing and nutrition tips.',
        },
      },
      required: ['targets', 'hasMealReview', 'timingTips'],
    },
    nextSteps: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 clear action items for the user this week.',
    },
  },
  required: [
    'headline',
    'detectedSubject',
    'summary',
    'visualObservations',
    'safety',
    'workoutSchedule',
    'nutrition',
    'nextSteps',
  ],
};

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function normalizeBase64(data: string): string {
  const trimmed = data.trim();
  const commaIdx = trimmed.indexOf(',');
  if (trimmed.startsWith('data:') && commaIdx !== -1) {
    return trimmed.slice(commaIdx + 1).trim();
  }
  return trimmed;
}

const app = express();
app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(express.json({ limit: '14mb' }));

app.post('/api/analyze', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
    const imageBase64 = normalizeBase64(rawImage);
    const mimeType = sanitizeText(body.mimeType, 40).toLowerCase();
    const focus = sanitizeText(body.focus, 40);
    const goal = sanitizeText(body.goal, 40);
    const experience = sanitizeText(body.experience, 30);
    const notes = sanitizeText(body.notes, 1500);
    const customSchedule = sanitizeText(body.customSchedule, 3000);
    const rawDays = Number(body.daysPerWeek);
    const daysPerWeek =
      Number.isInteger(rawDays) && rawDays >= 2 && rawDays <= 6 ? rawDays : 4;

    if (!imageBase64 || imageBase64.length < 64) {
      res.status(400).json({ error: 'Please upload or capture a photo first.' });
      return;
    }

    if (imageBase64.length > MAX_BASE64_LENGTH) {
      res
        .status(413)
        .json({ error: 'Photo is too large. Please use an image under 8 MB.' });
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: 'Unsupported image format. Please use JPEG, PNG, or WebP.',
      });
      return;
    }

    const safeFocus = ALLOWED_FOCUSES.has(focus) ? focus : 'General Check-in';
    const safeGoal = ALLOWED_GOALS.has(goal) ? goal : 'Fat Loss';
    const safeExperience = ALLOWED_EXPERIENCES.has(experience)
      ? experience
      : 'Beginner';

    const ai = getGeminiClient();

    const promptText = [
      `Analyze this fitness check-in photo carefully.`,
      `Check-in focus: ${safeFocus}.`,
      `Primary goal: ${safeGoal}.`,
      `Experience level: ${safeExperience}.`,
      `Target training days per week: ${daysPerWeek}.`,
      notes
        ? `User notes, symptoms, and discomfort: "${notes}".`
        : `User notes, symptoms, and discomfort: None reported.`,
      customSchedule
        ? `User entered custom schedule & sets:\n${customSchedule}\nPreserve and refine the user's entered schedule and sets where appropriate, noting any safety adjustments.`
        : '',
      `Instructions:`,
      `- Ground visualObservations strictly in details actually visible in the photo. Do not invent measurements or medical diagnoses.`,
      `- If the user reports sharp pain, numbness, swelling, dizziness, chest pain, or joint instability, set safety.status to "Consult Clinician" and clearly explain when to stop training.`,
      `- If the user reports mild soreness, stiffness, or nagging joint discomfort, set safety.status to "Modify Load" and give specific joint-friendly exercise alternatives.`,
      `- Otherwise, set safety.status to "Standard".`,
      `- Build workoutSchedule with exactly ${daysPerWeek} practical training days tailored to ${safeGoal}, ${safeExperience} experience, any visible equipment or environment, and any reported discomfort. Include 4 to 6 exercises per day.`,
      `- Set nutrition.hasMealReview to true ONLY if the image shows food/a meal; when true, fill mealReviewSummary, mealEstimatedCalories, mealEstimatedProtein, mealEstimatedCarbs, mealEstimatedFats, and mealSwaps.`,
      `- Include concise, realistic daily macro/hydration ranges (note them as general coaching estimates when bodyweight/height are unknown).`,
      `- Write directly in plain, encouraging, practical coaching language.`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are GymBuddy, an evidence-based strength, conditioning, and nutrition coach. You never diagnose medical conditions; you prioritize safe movement mechanics, sustainable nutrition habits, and clear recommendations when a user should consult a healthcare professional.',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawOutput = interaction.output_text?.trim();
    if (!rawOutput) {
      res.status(502).json({
        error: 'No coaching report was returned. Please try again.',
      });
      return;
    }

    const parsed = JSON.parse(rawOutput) as Record<string, unknown>;
    const rawNutrition = (parsed.nutrition ?? {}) as Record<string, unknown>;
    const hasMealReview = Boolean(rawNutrition.hasMealReview);

    const normalized = {
      headline:
        typeof parsed.headline === 'string' && parsed.headline.trim()
          ? parsed.headline.trim()
          : `${safeGoal} Check-in Plan`,
      detectedSubject:
        typeof parsed.detectedSubject === 'string' &&
        parsed.detectedSubject.trim()
          ? parsed.detectedSubject.trim()
          : safeFocus,
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
      visualObservations: Array.isArray(parsed.visualObservations)
        ? parsed.visualObservations
            .filter((s): s is string => typeof s === 'string' && !!s.trim())
            .slice(0, 6)
        : [],
      safety: {
        status:
          parsed.safety &&
          typeof parsed.safety === 'object' &&
          ['Standard', 'Modify Load', 'Consult Clinician'].includes(
            String((parsed.safety as Record<string, unknown>).status)
          )
            ? (String((parsed.safety as Record<string, unknown>).status) as
                | 'Standard'
                | 'Modify Load'
                | 'Consult Clinician')
            : 'Standard',
        summary:
          parsed.safety &&
          typeof parsed.safety === 'object' &&
          typeof (parsed.safety as Record<string, unknown>).summary === 'string'
            ? String((parsed.safety as Record<string, unknown>).summary).trim()
            : 'Follow controlled tempo and stop if sharp pain occurs.',
        modifications:
          parsed.safety &&
          typeof parsed.safety === 'object' &&
          Array.isArray((parsed.safety as Record<string, unknown>).modifications)
            ? (
                (parsed.safety as Record<string, unknown>)
                  .modifications as unknown[]
              ).filter((s): s is string => typeof s === 'string' && !!s.trim())
            : [],
        redFlags:
          parsed.safety &&
          typeof parsed.safety === 'object' &&
          Array.isArray((parsed.safety as Record<string, unknown>).redFlags)
            ? (
                (parsed.safety as Record<string, unknown>).redFlags as unknown[]
              ).filter((s): s is string => typeof s === 'string' && !!s.trim())
            : [],
        warmupChecklist:
          parsed.safety &&
          typeof parsed.safety === 'object' &&
          Array.isArray(
            (parsed.safety as Record<string, unknown>).warmupChecklist
          )
            ? (
                (parsed.safety as Record<string, unknown>)
                  .warmupChecklist as unknown[]
              ).filter((s): s is string => typeof s === 'string' && !!s.trim())
            : [],
      },
      workoutSchedule: Array.isArray(parsed.workoutSchedule)
        ? parsed.workoutSchedule
        : [],
      nutrition: {
        targets: rawNutrition.targets ?? {
          calories: 'Estimated on intake',
          protein: '1.6-2.0 g/kg bodyweight',
          carbs: 'Moderate around training',
          fats: '0.6-0.9 g/kg bodyweight',
          hydration: '2.5-3.0 L daily',
        },
        mealReview: hasMealReview
          ? {
              summary: sanitizeText(rawNutrition.mealReviewSummary, 600),
              estimatedCalories:
                sanitizeText(rawNutrition.mealEstimatedCalories, 80) ||
                'Not estimated',
              estimatedProtein:
                sanitizeText(rawNutrition.mealEstimatedProtein, 80) ||
                'Not estimated',
              estimatedCarbs:
                sanitizeText(rawNutrition.mealEstimatedCarbs, 80) ||
                'Not estimated',
              estimatedFats:
                sanitizeText(rawNutrition.mealEstimatedFats, 80) ||
                'Not estimated',
              swaps: Array.isArray(rawNutrition.mealSwaps)
                ? rawNutrition.mealSwaps
                    .filter(
                      (s): s is string => typeof s === 'string' && !!s.trim()
                    )
                    .slice(0, 5)
                : [],
            }
          : null,
        timingTips: Array.isArray(rawNutrition.timingTips)
          ? rawNutrition.timingTips
              .filter((s): s is string => typeof s === 'string' && !!s.trim())
              .slice(0, 5)
          : [],
      },
      nextSteps: Array.isArray(parsed.nextSteps)
        ? parsed.nextSteps
            .filter((s): s is string => typeof s === 'string' && !!s.trim())
            .slice(0, 6)
        : [],
    };

    res.json({ result: normalized });
  } catch (err) {
    console.error('Error in /api/analyze:', err instanceof Error ? err.message : 'Unknown error');
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/followup', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const question = sanitizeText(body.question, 600);
    const contextSummary = sanitizeText(body.contextSummary, 3000);

    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are GymBuddy, an evidence-based fitness and nutrition coach answering a brief follow-up question about a check-in report. Keep responses concise (3-5 short sentences or a tight list), practical, plain-text only (no markdown code fences or headings), and emphasize medical consultation if symptoms sound severe.',
      input: [
        contextSummary
          ? `Current check-in context:\n${contextSummary}\n\nUser question: ${question}`
          : `User question: ${question}`,
      ].join('\n'),
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      res.status(502).json({ error: 'No response returned. Please try again.' });
      return;
    }

    res.json({ answer });
  } catch (err) {
    console.error('Error in /api/followup:', err instanceof Error ? err.message : 'Unknown error');
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GymBuddy server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
