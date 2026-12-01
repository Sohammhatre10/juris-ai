import { apiRequest } from './api';
import { BASE_REPORT } from './mockData';
import { FollowUp, Report } from './types';

export interface Answer {
  id: string;
  prompt: string;
  text: string;
}

export interface BuiltReport {
  report: Report;
  source: 'groq' | 'offline';
  notice?: string;
}

function copyReport(base: Report, transcript: string, flags: string[]): Report {
  return {
    ...base,
    summary: [...base.summary] as [string, string, string],
    timeline: base.timeline.map((item) => ({ ...item })),
    parties: base.parties.map((item) => ({ ...item })),
    amounts: base.amounts.map((item) => ({ ...item })),
    documents: base.documents.map((item) => ({ ...item })),
    missingInfo: [...base.missingInfo],
    suggestedQuestions: [...base.suggestedQuestions],
    confidenceFlags: flags,
    originalTranscript: transcript.trim() || base.originalTranscript,
    englishTranscript: base.englishTranscript,
  };
}

/** Used only when Groq cannot be reached. It folds the client's own follow-up words into the last report. */
export function applyAnswersOffline(transcript: string, flags: string[], answers: Answer[], base?: Report): Report {
  const report = copyReport(base || BASE_REPORT, transcript, flags);
  for (const answer of answers) {
    const said = answer.text.trim();
    if (!said) continue;
    if (answer.id === 'who' || /name/i.test(answer.prompt)) {
      report.parties = report.parties.map((party) => (party.role === 'landlord' || party.name === 'unclear' ? { ...party, name: said } : party));
      report.missingInfo = report.missingInfo.filter((item) => !item.toLowerCase().includes('name'));
      report.summary = [report.summary[0], report.summary[1], `The client says: ${said}.`];
    } else if (answer.id === 'paid' || /when|date/i.test(answer.prompt)) {
      report.timeline.push({ when: said, event: 'Client said this about the timing.', certainty: 'stated' });
      report.missingInfo = report.missingInfo.filter((item) => !item.toLowerCase().includes('date'));
    } else {
      report.documents.push({ name: said });
    }
    report.originalTranscript = `${report.originalTranscript}\n${said}`;
    report.englishTranscript = `${report.englishTranscript}\n${said}`;
  }
  return report;
}

export function questionsFromReport(report?: Report): FollowUp[] {
  const prompts = report?.suggestedQuestions?.filter(Boolean) ?? [];
  const source = prompts.length > 0 ? prompts : (report?.missingInfo ?? []);
  return source.slice(0, 3).map((prompt, index) => ({ id: `q${index + 1}`, prompt }));
}

export const LlmService = {
  async build(token: string | undefined, transcript: string, flags: string[], answers: Answer[], base?: Report): Promise<BuiltReport> {
    if (!token) {
      return { report: applyAnswersOffline(transcript, flags, answers, base), source: 'offline', notice: 'Sign in to use Llama 3.3.' };
    }
    try {
      const payload = await apiRequest<{ report: Report; model: string }>('/api/llm/report', {
        method: 'POST',
        token,
        body: { transcript, flags, answers },
      });
      return { report: payload.report, source: 'groq' };
    } catch (error) {
      const notice = error instanceof Error ? error.message : 'Llama 3.3 is unavailable.';
      return { report: applyAnswersOffline(transcript, flags, answers, base), source: 'offline', notice };
    }
  },
  async questions(token: string | undefined, transcript: string, missingInfo: string[]): Promise<FollowUp[]> {
    if (!token) return [];
    try {
      const payload = await apiRequest<{ questions: FollowUp[] }>('/api/llm/questions', {
        method: 'POST',
        token,
        body: { transcript, missingInfo },
      });
      return payload.questions ?? [];
    } catch {
      return [];
    }
  },
};
