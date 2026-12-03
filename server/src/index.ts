import bcrypt from 'bcryptjs';
import cors from 'cors';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import multer from 'multer';
import { createToken, requireAuth } from './auth.js';
import { generateReport, transcribeAudio, UpstreamServiceError } from './groq.js';
import { ReportModel, toLawyerProfile, UserModel, type UserRole } from './models.js';

dotenv.config({ path: ['.env', '../.env'] });

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!file.mimetype.startsWith('audio/')) {
      callback(new Error('Upload an audio recording.'));
      return;
    }
    callback(null, true);
  },
});

app.use((request, response, next) => {
  const requestId = randomUUID();
  const startedAt = Date.now();
  response.setHeader('X-Request-Id', requestId);
  console.info(
    `[API] -> id=${requestId} method=${request.method} path=${request.path} contentType=${request.get('content-type') ?? 'none'} contentLength=${request.get('content-length') ?? 'unknown'}`
  );
  response.on('finish', () => {
    console.info(
      `[API] <- id=${requestId} method=${request.method} path=${request.path} status=${response.statusCode} durationMs=${Date.now() - startedAt}`
    );
  });
  next();
});

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function publicUser(user: { _id: mongoose.Types.ObjectId; name: string; email: string; role: UserRole; areas: string[]; languages: string[]; years: number }) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    areas: user.areas,
    languages: user.languages,
    years: user.years,
  };
}

function parseStringArray(value: unknown, maxItems = 8): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, maxItems);
}

function escapedRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));

app.post('/api/auth/register', async (request, response, next) => {
  try {
    const name = typeof request.body.name === 'string' ? request.body.name.trim() : '';
    const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body.password === 'string' ? request.body.password : '';
    const role = request.body.role;
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
      response.status(400).json({ error: 'Enter a name, valid email, and password with at least 8 characters.' });
      return;
    }
    if (role !== 'client' && role !== 'lawyer') {
      response.status(400).json({ error: 'Choose a client or lawyer account.' });
      return;
    }

    const user = await UserModel.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role,
      areas: role === 'lawyer' ? parseStringArray(request.body.areas) : [],
      languages: role === 'lawyer' ? parseStringArray(request.body.languages) : [],
      years: role === 'lawyer' && Number.isFinite(Number(request.body.years)) ? Math.max(0, Math.min(70, Number(request.body.years))) : 0,
    });
    response.status(201).json({ token: createToken({ id: user._id.toString(), role }), user: publicUser(user) });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      response.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }
    next(error);
  }
});

app.post('/api/auth/login', async (request, response, next) => {
  try {
    const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body.password === 'string' ? request.body.password : '';
    const user = await UserModel.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      response.status(401).json({ error: 'Email or password is incorrect.' });
      return;
    }
    response.json({ token: createToken({ id: user._id.toString(), role: user.role }), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', requireAuth, async (request, response, next) => {
  try {
    const user = await UserModel.findById(request.auth?.id);
    if (!user) {
      response.status(401).json({ error: 'This account no longer exists.' });
      return;
    }
    response.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/lawyers', requireAuth, async (request, response, next) => {
  try {
    const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 80) : '';
    const filter: Record<string, unknown> = { role: 'lawyer' };
    if (search) {
      const matcher = new RegExp(escapedRegex(search), 'i');
      filter.$or = [{ name: matcher }, { areas: matcher }, { languages: matcher }];
    }
    const lawyers = await UserModel.find(filter).sort({ name: 1 }).limit(100);
    response.json({ lawyers: lawyers.map(toLawyerProfile) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/transcriptions', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'client') {
    response.status(403).json({ error: 'Only client accounts can submit a recording.' });
    return;
  }
  upload.single('audio')(request, response, async (uploadError) => {
    if (uploadError) {
      next(uploadError);
      return;
    }
    if (!request.file) {
      response.status(400).json({ error: 'Record a voice message before continuing.' });
      return;
    }
    try {
      response.json({ transcript: await transcribeAudio(request.file) });
    } catch (error) {
      next(error);
    }
  });
});

app.post('/api/reports', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'client') {
    response.status(403).json({ error: 'Only client accounts can generate reports.' });
    return;
  }
  try {
    const transcript = typeof request.body.transcript === 'string' ? request.body.transcript.trim().slice(0, 30000) : '';
    if (transcript.length < 8) {
      response.status(400).json({ error: 'A transcript of at least 8 characters is required.' });
      return;
    }
    const client = await UserModel.findById(request.auth.id);
    if (!client) {
      response.status(401).json({ error: 'This account no longer exists.' });
      return;
    }
    const report = await generateReport(transcript);
    const saved = await ReportModel.create({
      clientId: client._id,
      clientName: client.name,
      report,
      status: 'draft',
    });
    response.status(201).json({ id: saved._id.toString(), report: saved.report });
  } catch (error) {
    next(error);
  }
});

app.post('/api/cases', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'client') {
    response.status(403).json({ error: 'Only clients can send reports to a lawyer.' });
    return;
  }
  try {
    const { reportId, lawyerId } = request.body as { reportId?: unknown; lawyerId?: unknown };
    if (typeof reportId !== 'string' || typeof lawyerId !== 'string') {
      response.status(400).json({ error: 'Choose a report and lawyer.' });
      return;
    }
    const lawyer = await UserModel.findOne({ _id: lawyerId, role: 'lawyer' });
    const report = await ReportModel.findOne({ _id: reportId, clientId: request.auth.id, status: 'draft' });
    if (!lawyer || !report) {
      response.status(404).json({ error: 'The selected report or lawyer could not be found.' });
      return;
    }
    report.lawyerId = lawyer._id;
    report.status = 'sent';
    await report.save();
    response.status(201).json({ caseId: report._id.toString() });
  } catch (error) {
    next(error);
  }
});

app.get('/api/cases', requireAuth, async (request, response, next) => {
  try {
    const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 80) : '';
    const filter: Record<string, unknown> =
      request.auth?.role === 'lawyer'
        ? { lawyerId: request.auth.id, status: { $ne: 'draft' } }
        : { clientId: request.auth?.id, status: { $ne: 'draft' } };
    if (search) {
      const matcher = new RegExp(escapedRegex(search), 'i');
      filter.$or = [{ clientName: matcher }, { 'report.category': matcher }, { 'report.summary': matcher }, { 'report.originalTranscript': matcher }];
    }
    const cases = await ReportModel.find(filter).sort({ createdAt: -1 }).limit(100);
    response.json({
      cases: cases.map((item) => ({
        id: item._id.toString(),
        clientName: item.clientName,
        lawyerId: item.lawyerId?.toString(),
        status: item.status,
        createdAt: item.createdAt.toISOString(),
        report: item.report,
        message: item.message,
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/cases/:caseId/status', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'lawyer') {
    response.status(403).json({ error: 'Only the assigned lawyer can update a case.' });
    return;
  }
  const statuses = ['reviewing', 'accepted', 'in_progress', 'resolved'];
  const status = request.body.status;
  if (typeof status !== 'string' || !statuses.includes(status)) {
    response.status(400).json({ error: 'Choose a valid case status.' });
    return;
  }
  try {
    const report = await ReportModel.findOneAndUpdate(
      { _id: request.params.caseId, lawyerId: request.auth.id, status: { $ne: 'draft' } },
      { status, ...(typeof request.body.message === 'string' ? { message: request.body.message.slice(0, 1000) } : {}) },
      { new: true }
    );
    if (!report) {
      response.status(404).json({ error: 'The case could not be found.' });
      return;
    }
    response.json({ status: report.status });
  } catch (error) {
    next(error);
  }
});

app.patch('/api/cases/:caseId/message', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'client') {
    response.status(403).json({ error: 'Only the client can send a message.' });
    return;
  }
  const message = typeof request.body.message === 'string' ? request.body.message.trim().slice(0, 1000) : '';
  if (message.length < 2) {
    response.status(400).json({ error: 'Enter a message before sending.' });
    return;
  }
  try {
    const report = await ReportModel.findOneAndUpdate(
      { _id: request.params.caseId, clientId: request.auth.id, status: { $ne: 'draft' } },
      { message },
      { new: true }
    );
    if (!report) {
      response.status(404).json({ error: 'The case could not be found.' });
      return;
    }
    response.json({ message: report.message });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/cases/:caseId', requireAuth, async (request, response, next) => {
  if (request.auth?.role !== 'lawyer') {
    response.status(403).json({ error: 'Only the assigned lawyer can decline a case.' });
    return;
  }
  try {
    const report = await ReportModel.findOneAndDelete({
      _id: request.params.caseId,
      lawyerId: request.auth.id,
      status: 'sent',
    });
    if (!report) {
      response.status(404).json({ error: 'This request can no longer be declined.' });
      return;
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, request: Request, response: Response, _next: NextFunction) => {
  const message = error instanceof Error ? error.message : 'Unexpected API error.';
  const requestId = response.getHeader('X-Request-Id') ?? 'unknown';
  console.error(
    `[API] !! id=${requestId} method=${request.method} path=${request.path}`,
    error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error
  );

  if (error instanceof UpstreamServiceError) {
    response.status(502).json({ error: error.message, requestId });
    return;
  }
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    response.status(413).json({ error: 'The recording must be 25 MB or smaller.', requestId });
    return;
  }
  if (message === 'Upload an audio recording.') {
    response.status(400).json({ error: message, requestId });
    return;
  }
  response.status(500).json({ error: message, requestId });
});

async function start() {
  const uri = process.env.mongodb_uri ?? process.env.MONGODB_URI;
  if (!uri) throw new Error('mongodb_uri is not configured. Set it in server/.env.');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters in server/.env.');
  }

  await mongoose.connect(uri);
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => console.log(`Saarthi API listening on port ${port}.`));
}

start().catch((error: unknown) => {
  console.error('Could not start Saarthi API:', error);
  process.exitCode = 1;
});
