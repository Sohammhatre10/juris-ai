import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });
dotenv.config({ path: path.join(root, 'server', '.env') });

function envValue(...keys) {
  for (const key of keys) {
    const value = process.env[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

const PORT = Number(envValue('PORT') || 4000);
const MONGO_URI = envValue('MONGO_URI', 'mongo_uri', 'MONGODB_URI');
const LLM_API_KEY = envValue('LLM_API_KEY', 'llm_Api_key', 'llm_api_key', 'GROQ_API_KEY');
const LLM_MODEL = envValue('LLM_MODEL') || 'llama-3.3-70b-versatile';
const JWT_SECRET = envValue('JWT_SECRET') || 'saarthi-dev-secret';

const SAMPLE_USERS = [
  { email: 'client@saarthi.app', password: 'Client@123', role: 'client', name: 'Ramesh Patil' },
  { email: 'lawyer@saarthi.app', password: 'Lawyer@123', role: 'lawyer', name: 'Meera Kulkarni' },
];

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    role: { type: String, enum: ['client', 'lawyer'], required: true },
    salt: { type: String, required: true },
    hash: { type: String, required: true },
  },
  { collection: 'users' }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return { salt, hash };
}

function passwordMatches(password, salt, hash) {
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, 'hex');
  return prev.length === next.length && timingSafeEqual(prev, next);
}

function signToken(user) {
  const body = Buffer.from(
    JSON.stringify({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function readToken(header) {
  const raw = String(header || '');
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : '';
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!payload.exp || payload.exp < Date.now()) return null;
    if (payload.role !== 'client' && payload.role !== 'lawyer') return null;
    return payload;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const payload = readToken(req.headers.authorization);
  if (!payload) {
    res.status(401).json({ error: 'Sign in again.' });
    return;
  }
  req.user = payload;
  next();
}

function parseModelJson(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}

function asString(value, fallback = 'unclear') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asStringList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean);
}

function normalizeReport(raw, transcript, flags) {
  const summary = asStringList(raw?.summary).slice(0, 3);
  while (summary.length < 3) summary.push('unclear');
  const urgency = raw?.urgency === 'low' || raw?.urgency === 'high' || raw?.urgency === 'medium' ? raw.urgency : 'medium';
  const timeline = Array.isArray(raw?.timeline)
    ? raw.timeline
        .map((item) => ({
          when: asString(item?.when),
          event: asString(item?.event, ''),
          certainty: item?.certainty === 'stated' ? 'stated' : 'unclear',
        }))
        .filter((item) => item.event)
    : [];
  const parties = Array.isArray(raw?.parties)
    ? raw.parties
        .map((item) => ({ role: asString(item?.role, 'party'), name: asString(item?.name) }))
        .filter((item) => item.role)
    : [];
  const amounts = Array.isArray(raw?.amounts)
    ? raw.amounts
        .map((item) => ({ value: asString(item?.value, ''), context: asString(item?.context, '') }))
        .filter((item) => item.value)
    : [];
  const documents = Array.isArray(raw?.documents)
    ? raw.documents
        .map((item) => ({ name: typeof item === 'string' ? item.trim() : typeof item?.name === 'string' ? item.name.trim() : '' }))
        .filter((item) => item.name)
    : [];

  return {
    summary,
    timeline,
    parties,
    amounts,
    documents,
    category: asString(raw?.category, 'Other'),
    urgency,
    emotionalTone: asString(raw?.emotionalTone, 'unclear'),
    missingInfo: asStringList(raw?.missingInfo),
    suggestedQuestions: asStringList(raw?.suggestedQuestions).slice(0, 3),
    originalTranscript: transcript,
    englishTranscript: asString(raw?.englishTranscript, transcript),
    confidenceFlags: Array.isArray(flags) ? flags.filter((flag) => typeof flag === 'string') : [],
  };
}

async function groqJson(system, user) {
  if (!LLM_API_KEY) {
    const error = new Error('LLM_API_KEY is missing from .env.');
    error.status = 503;
    throw error;
  }
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${LLM_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.message || `Groq request failed (${response.status}).`;
    const error = new Error(message);
    error.status = 502;
    throw error;
  }
  const text = body?.choices?.[0]?.message?.content;
  if (!text) {
    const error = new Error('Groq returned an empty reply.');
    error.status = 502;
    throw error;
  }
  return parseModelJson(text);
}

async function seedUsers() {
  for (const sample of SAMPLE_USERS) {
    const { salt, hash } = hashPassword(sample.password);
    await User.updateOne(
      { email: sample.email },
      { $set: { email: sample.email, name: sample.name, role: sample.role, salt, hash } },
      { upsert: true }
    );
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model: LLM_MODEL, llm: Boolean(LLM_API_KEY) });
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Enter your email and password.' });
      return;
    }
    const user = await User.findOne({ email });
    if (!user || !passwordMatches(password, user.salt, user.hash)) {
      res.status(401).json({ error: 'Email or password is wrong.' });
      return;
    }
    res.json({
      token: signToken(user),
      user: { email: user.email, name: user.name, role: user.role },
    });
  } catch {
    res.status(500).json({ error: 'Could not sign in.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ email: req.user.email, name: req.user.name, role: req.user.role });
});

app.post('/api/llm/report', requireAuth, async (req, res) => {
  const transcript = String(req.body?.transcript || '').trim();
  const flags = Array.isArray(req.body?.flags) ? req.body.flags : [];
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  if (transcript.length < 8) {
    res.status(400).json({ error: 'The transcript is too short to read.' });
    return;
  }
  const answerLines = answers
    .filter((item) => item && typeof item.text === 'string' && item.text.trim())
    .map((item) => `Q: ${item.prompt || item.id}\nA: ${item.text.trim()}`)
    .join('\n');
  try {
    const raw = await groqJson(
      [
        'You turn a client intake into a factual brief for a lawyer.',
        'Use only facts the client stated in the transcript or follow-up answers.',
        'If a name, date, amount, or document was not stated, write "unclear" and add it to missingInfo.',
        'Do not give legal advice and do not invent parties, money, or dates.',
        'Write summary as exactly 3 short sentences in English.',
        'category is a short practice area such as Tenancy, Employment, Consumer, or Other.',
        'urgency is low, medium, or high.',
        'suggestedQuestions is 0 to 3 short questions for facts that are still missing.',
        'Return JSON with keys: summary, timeline, parties, amounts, documents, category, urgency, emotionalTone, missingInfo, suggestedQuestions, englishTranscript.',
        'timeline items use when, event, certainty ("stated" or "unclear").',
        'parties use role and name. amounts use value and context. documents use name.',
      ].join(' '),
      `Transcript:\n${transcript}\n\nFollow-up answers:\n${answerLines || 'none'}`
    );
    res.json({ report: normalizeReport(raw, transcript, flags), model: LLM_MODEL });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message || 'The model could not read this transcript.' });
  }
});

app.post('/api/llm/questions', requireAuth, async (req, res) => {
  const transcript = String(req.body?.transcript || '').trim();
  const missing = Array.isArray(req.body?.missingInfo) ? req.body.missingInfo.filter((item) => typeof item === 'string') : [];
  if (!transcript) {
    res.json({ questions: [] });
    return;
  }
  try {
    const raw = await groqJson(
      [
        'Write follow-up questions for a legal intake.',
        'Ask only for facts that were not already stated.',
        'Return JSON: {"questions":[{"id":"q1","prompt":"..."}]} with at most 3 questions.',
        'If nothing important is missing, return {"questions":[]}.',
        'Do not give legal advice.',
      ].join(' '),
      `Transcript:\n${transcript}\n\nAlready noted as missing:\n${missing.join('\n') || 'none'}`
    );
    const questions = Array.isArray(raw?.questions)
      ? raw.questions
          .map((item, index) => ({
            id: asString(item?.id, `q${index + 1}`),
            prompt: asString(item?.prompt, ''),
          }))
          .filter((item) => item.prompt)
          .slice(0, 3)
      : [];
    res.json({ questions });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message || 'The model could not write follow-up questions.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'That route does not exist.' });
});

if (!MONGO_URI) {
  console.error('Missing Mongo connection string. Set MONGO_URI or mongo_uri in .env.');
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  await seedUsers();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Saarthi API on http://localhost:${PORT}`);
    console.log(`LLM model: ${LLM_MODEL}${LLM_API_KEY ? '' : ' (LLM_API_KEY missing)'}`);
    console.log('Sample logins:');
    for (const sample of SAMPLE_USERS) {
      console.log(`  ${sample.role}: ${sample.email} / ${sample.password}`);
    }
  });
} catch (error) {
  console.error(error.message || error);
  process.exit(1);
}
