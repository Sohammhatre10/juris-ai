import Groq, { APIError, toFile } from 'groq-sdk';
import type { Report } from '../../src/services/types.js';

export class UpstreamServiceError extends Error {
  constructor(
    readonly task: string,
    readonly status: number | undefined,
    readonly code: string | undefined,
    message: string
  ) {
    super(message);
    this.name = 'UpstreamServiceError';
  }
}

function apiKey(): string {
  const key = process.env.GROQ_API_KEY ?? process.env.LLM_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY is not configured on the API server.');
  return key;
}

function groqClient(): Groq {
  const baseURL = (process.env.GROQ_API_BASE_URL ?? process.env.LLM_API_URL ?? 'https://api.groq.com')
    .replace(/\/+$/, '')
    .replace(/\/(chat\/completions|audio\/transcriptions)$/, '')
    .replace(/\/openai\/v1$/, '');
  return new Groq({ apiKey: apiKey(), baseURL });
}

function chatModel(): string {
  return process.env.GROQ_CHAT_MODEL ?? process.env.LLM_MODEL ?? 'llama-3.3-70b-versatile';
}

function groqError(error: unknown, task: string): UpstreamServiceError {
  const status = error instanceof APIError ? error.status : undefined;
  const details = error instanceof APIError ? error.error : undefined;
  let providerMessage = error instanceof Error ? error.message.slice(0, 400) : 'Unknown Groq error.';
  let providerCode: string | undefined;
  if (typeof details === 'object' && details !== null) {
    if ('message' in details && typeof details.message === 'string') providerMessage = details.message.slice(0, 400);
    if ('code' in details && typeof details.code === 'string') providerCode = details.code;
  }

  console.error(
    `[Groq] task=${task} status=${status ?? 'connection-error'} code=${providerCode ?? 'none'} message=${providerMessage}`
  );

  let message = `Groq ${task} failed${status ? ` (${status})` : ''}${providerCode ? ` (${providerCode})` : ''}.`;
  if (providerCode === 'organization_restricted') {
    message = 'Groq has restricted the configured API organization. Check your Groq Console or contact Groq Support.';
  } else if (status === 401 || status === 403) {
    message = 'Groq rejected the configured API key or organization. Check the server Groq credentials and account access.';
  } else if (status === 429) {
    message = 'Groq rate limit or usage quota reached. Check your Groq account limits and try again later.';
  } else if (status === 400) {
    message = `Groq rejected the ${task} request${providerCode ? ` (${providerCode})` : ''}: ${providerMessage}`;
  } else if (status === undefined) {
    message = `Could not connect to Groq for ${task}. Check the server's network connection and Groq base URL.`;
  }

  return new UpstreamServiceError(task, status, providerCode, message);
}

async function withGroqError<T>(task: string, request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    throw groqError(error, task);
  }
}

export async function transcribeAudio(file: Express.Multer.File): Promise<string> {
  const uploadedFile = await toFile(file.buffer, file.originalname, { type: file.mimetype });
  const result = await withGroqError('transcription', () =>
    groqClient().audio.transcriptions.create({
      file: uploadedFile,
      model: 'whisper-large-v3-turbo',
      response_format: 'json',
    })
  );
  if (!result.text.trim()) {
    throw new Error('Groq transcription returned no usable text.');
  }
  return result.text.trim();
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, 30) : [];
}

function parseReport(value: unknown, transcript: string): Report {
  if (typeof value !== 'object' || value === null) throw new Error('Groq returned an invalid report.');
  const data = value as Record<string, unknown>;
  const summary = stringList(data.summary);
  if (summary.length < 3 || typeof data.category !== 'string') throw new Error('Groq returned an incomplete report.');

  const timeline = Array.isArray(data.timeline)
    ? data.timeline.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const row = item as Record<string, unknown>;
        if (typeof row.when !== 'string' || typeof row.event !== 'string') return [];
        return [{ when: row.when, event: row.event, certainty: row.certainty === 'stated' ? 'stated' as const : 'unclear' as const }];
      })
    : [];
  const parties = Array.isArray(data.parties)
    ? data.parties.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const row = item as Record<string, unknown>;
        return typeof row.role === 'string' && typeof row.name === 'string' ? [{ role: row.role, name: row.name }] : [];
      })
    : [];
  const amounts = Array.isArray(data.amounts)
    ? data.amounts.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const row = item as Record<string, unknown>;
        return typeof row.value === 'string' && typeof row.context === 'string' ? [{ value: row.value, context: row.context }] : [];
      })
    : [];
  const documents = Array.isArray(data.documents)
    ? data.documents.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const row = item as Record<string, unknown>;
        return typeof row.name === 'string' ? [{ name: row.name }] : [];
      })
    : [];
  const urgency = data.urgency === 'high' || data.urgency === 'medium' ? data.urgency : 'low';

  return {
    summary: [summary[0], summary[1], summary[2]],
    timeline,
    parties,
    amounts,
    documents,
    category: data.category,
    urgency,
    emotionalTone: typeof data.emotionalTone === 'string' ? data.emotionalTone : 'unclear',
    missingInfo: stringList(data.missingInfo),
    suggestedQuestions: stringList(data.suggestedQuestions),
    originalTranscript: transcript,
    englishTranscript: typeof data.englishTranscript === 'string' ? data.englishTranscript : transcript,
    confidenceFlags: [],
  };
}

export async function generateReport(transcript: string): Promise<Report> {
  const completion = await withGroqError('report generation', () =>
    groqClient().chat.completions.create({
      model: chatModel(),
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Create a concise factual intake report for a lawyer from the client transcript. Do not invent facts or give legal advice. Mark unknown details as unclear and list them in missingInfo. Return JSON with keys summary (exactly 3 strings), timeline (array of {when,event,certainty}), parties (array of {role,name}), amounts (array of {value,context}), documents (array of {name}), category, urgency (low|medium|high), emotionalTone, missingInfo (string array), suggestedQuestions (string array), englishTranscript. Use only facts in the transcript.',
        },
        { role: 'user', content: transcript },
      ],
    })
  );

  const content = completion.choices[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new Error('Groq returned an empty report response.');
  }
  return parseReport(JSON.parse(content) as unknown, transcript);
}
