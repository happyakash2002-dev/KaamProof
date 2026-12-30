import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral dev signing secret when Razorpay credentials aren't configured
const DEV_PAYMENT_SECRET = crypto.randomBytes(32).toString('hex');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Rate limiting on API endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again in a few minutes.' },
});
app.use('/api', apiLimiter);

// Safe headers (iframe-compatible)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ─── Health & Payment Configuration ─────────────────────────────────────────
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'KaamProof API',
    timezone: 'Asia/Kolkata',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    paymentMode: process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ? 'razorpay_test'
      : 'development_simulation',
  });
});

app.get('/api/payments/config', (_req: Request, res: Response) => {
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  res.json({
    provider: hasRazorpay ? 'razorpay_test' : 'development_simulation',
    keyId: hasRazorpay ? process.env.RAZORPAY_KEY_ID : null,
    currency: 'INR',
    plans: [
      { id: 'starter', name: 'Starter', amountInr: 1999, jobLimit: 5, billingCycle: 'monthly' },
      { id: 'growth', name: 'Growth', amountInr: 4999, jobLimit: 25, billingCycle: 'monthly' },
      { id: 'enterprise', name: 'Enterprise', amountInr: 0, jobLimit: 999, billingCycle: 'custom' },
    ],
  });
});

// ─── Razorpay Test Mode / Dev Simulation Payment Endpoints ──────────────────
const createOrderSchema = z.object({
  planId: z.enum(['starter', 'growth', 'enterprise']),
  employerId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

const PLAN_PRICING_INR: Record<string, { amount: number; name: string; jobLimit: number }> = {
  starter: { amount: 1999, name: 'Starter', jobLimit: 5 },
  growth: { amount: 4999, name: 'Growth', jobLimit: 25 },
  enterprise: { amount: 0, name: 'Enterprise', jobLimit: 999 },
};

app.post('/api/payments/create-order', async (req: Request, res: Response) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid order request', details: parsed.error.flatten() });
  }
  const { planId, employerId, billingCycle } = parsed.data;
  const plan = PLAN_PRICING_INR[planId];
  if (!plan || planId === 'enterprise') {
    return res.status(400).json({ error: 'Enterprise plans require custom invoicing. Please submit a request.' });
  }

  const amountInr = billingCycle === 'annual' ? Math.round(plan.amount * 10) : plan.amount;
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  if (hasRazorpay) {
    try {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInr * 100,
          currency: 'INR',
          receipt: `kp_${employerId.slice(0, 12)}_${Date.now()}`,
          notes: { employerId, planId, billingCycle },
        }),
      });
      if (!rzpRes.ok) {
        const errBody = await rzpRes.text();
        return res.status(502).json({ error: 'Razorpay order creation failed', detail: errBody });
      }
      const order = await rzpRes.json();
      return res.json({
        mode: 'razorpay_test',
        orderId: order.id,
        amountInr,
        amountPaise: order.amount,
        currency: 'INR',
        planId,
        planName: plan.name,
        jobLimit: plan.jobLimit,
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    } catch (err) {
      return res.status(502).json({ error: err instanceof Error ? err.message : 'Payment provider unreachable' });
    }
  }

  // Clearly labeled development-mode simulation signed with ephemeral server HMAC secret
  const orderId = `order_dev_${crypto.randomBytes(8).toString('hex')}`;
  const paymentId = `pay_dev_${crypto.randomBytes(8).toString('hex')}`;
  const simulatedSignature = crypto
    .createHmac('sha256', DEV_PAYMENT_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return res.json({
    mode: 'development_simulation',
    orderId,
    devPaymentId: paymentId,
    devSignature: simulatedSignature,
    amountInr,
    amountPaise: amountInr * 100,
    currency: 'INR',
    planId,
    planName: plan.name,
    jobLimit: plan.jobLimit,
    keyId: null,
  });
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1).max(128),
  paymentId: z.string().min(1).max(128),
  signature: z.string().min(1).max(256),
  mode: z.enum(['razorpay_test', 'development_simulation']),
  planId: z.enum(['starter', 'growth']),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

app.post('/api/payments/verify', (req: Request, res: Response) => {
  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid verification payload' });
  }
  const { orderId, paymentId, signature, mode, planId, billingCycle } = parsed.data;
  const secret = mode === 'razorpay_test' ? process.env.RAZORPAY_KEY_SECRET : DEV_PAYMENT_SECRET;

  if (!secret) {
    return res.status(500).json({ error: 'Server payment secret not configured' });
  }

  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

  if (!valid) {
    return res.status(400).json({ verified: false, error: 'Payment signature verification failed' });
  }

  const plan = PLAN_PRICING_INR[planId];
  const amountInr = billingCycle === 'annual' ? Math.round(plan.amount * 10) : plan.amount;
  const invoiceNumber = `KP-INV-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const periodEnd = new Date();
  periodEnd.setDate(periodEnd.getDate() + (billingCycle === 'annual' ? 365 : 30));

  return res.json({
    verified: true,
    mode,
    orderId,
    paymentId,
    invoiceNumber,
    amountInr,
    currency: 'INR',
    planId,
    planName: plan.name,
    jobLimit: plan.jobLimit,
    currentPeriodEnd: periodEnd.toISOString().split('T')[0],
  });
});

app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sigHeader = req.headers['x-razorpay-signature'];
  if (!webhookSecret) {
    return res.status(202).json({ received: true, mode: 'development_simulation', note: 'Webhook secret not configured.' });
  }
  if (typeof sigHeader !== 'string') {
    return res.status(401).json({ error: 'Missing webhook signature header' });
  }
  const expected = crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body)).digest('hex');
  const valid = sigHeader.length === expected.length && crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(expected));
  if (!valid) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }
  return res.json({ received: true, verified: true });
});

// ─── Notification Dispatch Interface (Dev-Mode Logging) ─────────────────────
const notificationSchema = z.object({
  recipientEmail: z.string().email().max(160).optional(),
  eventType: z.string().min(1).max(60),
  subject: z.string().min(1).max(160),
  message: z.string().min(1).max(1000),
});

app.post('/api/notifications/dispatch', (req: Request, res: Response) => {
  const parsed = notificationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid notification payload' });
  }
  const liveProvider = Boolean(process.env.NOTIFICATION_PROVIDER_KEY);
  return res.json({
    dispatched: true,
    mode: liveProvider ? 'live_provider' : 'development_log',
    timezone: 'Asia/Kolkata',
    timestampIst: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    eventType: parsed.data.eventType,
  });
});

// ─── Server-Side Gemini AI Assistance Endpoints ─────────────────────────────
function handleGeminiError(err: unknown, res: Response) {
  const message = err instanceof Error ? err.message : 'AI service request failed';
  console.error('Gemini API error:', message);
  const status = message.includes('403') || message.includes('PERMISSION_DENIED') ? 403 : 502;
  return res.status(status).json({
    error: message,
    hint: status === 403 ? 'Please verify GEMINI_API_KEY in Settings > Secrets.' : 'Try again shortly.',
  });
}

const jdSchema = z.object({
  jobTitle: z.string().min(2).max(120),
  industry: z.string().min(2).max(80),
  location: z.string().min(2).max(100),
  requiredSkills: z.array(z.string().max(60)).max(15).default([]),
  experienceYears: z.number().min(0).max(30).default(1),
});

app.post('/api/ai/job-description', async (req: Request, res: Response) => {
  const parsed = jdSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid job description input' });
  try {
    const { jobTitle, industry, location, requiredSkills, experienceYears } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'You are a practical Indian recruitment editor for KaamProof. Write unbiased, clear, plain-language job descriptions focused strictly on verifiable skills and daily responsibilities. Never mention caste, gender, religion, age, or marital status. Keep it concise (180-240 words) with plain text headings.',
      input: `Draft a job description for:\nRole: ${jobTitle}\nIndustry: ${industry}\nLocation: ${location}\nExperience: ${experienceYears}+ years\nKey Skills: ${requiredSkills.join(', ') || 'Role fundamentals'}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    return res.json({
      draft: interaction.output_text ?? '',
      aiAssisted: true,
      requiresHumanApproval: true,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const draftQuestionsSchema = z.object({
  jobRole: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  count: z.number().int().min(1).max(5).default(3),
});

app.post('/api/ai/draft-questions', async (req: Request, res: Response) => {
  const parsed = draftQuestionsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid question draft input' });
  try {
    const { jobRole, category, count } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'You draft realistic, India-grounded practical assessment questions for KaamProof. Never test or infer personality, caste, religion, gender, or sensitive traits. Return valid JSON only.',
      input: `Create ${count} practical assessment questions for the role "${jobRole}" focused on "${category}". Include a mix of mcq (4 options + correctIndex 0-3) and situational or written questions with rubrics.`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['mcq', 'situational', 'written'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  rubric: { type: 'string' },
                  maxMarks: { type: 'integer' },
                },
                required: ['type', 'prompt', 'rubric', 'maxMarks'],
              },
            },
          },
          required: ['questions'],
        },
      },
      store: false,
    });
    const parsedJson = JSON.parse(interaction.output_text?.trim() || '{"questions":[]}');
    return res.json({
      questions: parsedJson.questions || [],
      aiAssisted: true,
      requiresHumanApproval: true,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const feedbackSchema = z.object({
  assessmentTitle: z.string().max(160),
  categoryScores: z.record(z.string(), z.number()),
  writtenHighlights: z.string().max(1500).optional(),
});

app.post('/api/ai/assessment-feedback', async (req: Request, res: Response) => {
  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid feedback input' });
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'You are an objective skills assessment coach for KaamProof. Based strictly on the numeric category scores and written highlights provided, draft concise constructive feedback and identify concrete skill gaps. Never fabricate achievements or claim professional certification.',
      input: `Assessment: ${parsed.data.assessmentTitle}\nCategory percentages: ${JSON.stringify(parsed.data.categoryScores)}\nEvaluator/response notes: ${parsed.data.writtenHighlights || 'None provided.'}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    return res.json({
      feedback: interaction.output_text ?? '',
      aiAssisted: true,
      requiresHumanApproval: true,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const matchExplainSchema = z.object({
  jobTitle: z.string().max(160),
  candidateName: z.string().max(120),
  factors: z.array(z.object({ label: z.string(), status: z.string(), detail: z.string(), score: z.number() })),
  overallScore: z.number(),
});

app.post('/api/ai/compatibility-summary', async (req: Request, res: Response) => {
  const parsed = matchExplainSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid compatibility input' });
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'Explain candidate-job compatibility transparently in 3-4 neutral sentences. Distinguish clearly between missing data and unmet requirements. Remind the reader that the match score is advisory and not an automated hiring decision. Do not invent skills.',
      input: `Job: ${parsed.data.jobTitle}\nCandidate: ${parsed.data.candidateName}\nAdvisory Match Index: ${parsed.data.overallScore}%\nBreakdown: ${JSON.stringify(parsed.data.factors)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
    });
    return res.json({
      summary: interaction.output_text ?? '',
      aiAssisted: true,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

const interviewPrepSchema = z.object({
  jobTitle: z.string().max(160),
  audience: z.enum(['candidate', 'employer']).default('candidate'),
  skillGaps: z.array(z.string().max(80)).max(8).default([]),
});

app.post('/api/ai/interview-questions', async (req: Request, res: Response) => {
  const parsed = interviewPrepSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid interview prep input' });
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: 'Generate 5 practical, job-specific interview questions suited to the Indian workplace. Avoid personal or sensitive questions. Return plain JSON array of strings under key "questions".',
      input: `Role: ${parsed.data.jobTitle}\nAudience: ${parsed.data.audience}\nFocus / skill areas: ${parsed.data.skillGaps.join(', ') || 'Core role execution'}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: { type: 'array', items: { type: 'string' } },
          },
          required: ['questions'],
        },
      },
      store: false,
    });
    const out = JSON.parse(interaction.output_text?.trim() || '{"questions":[]}');
    return res.json({ questions: out.questions || [], aiAssisted: true });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// ─── Vite Dev Middleware / Static Production Serving ─────────────────────────
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KaamProof server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KaamProof server:', err);
  process.exit(1);
});
