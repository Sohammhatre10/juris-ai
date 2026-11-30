import { BASE_REPORT, FOLLOW_UPS } from './mockData';
import { FollowUp, Report } from './types';

export interface Answer {
  id: string;
  prompt: string;
  text: string;
}

/** Mock stand-in for the report model. It only rearranges words that were actually supplied. */
export const LlmService = {
  questions(): FollowUp[] {
    return FOLLOW_UPS;
  },
  build(transcript: string, flags: string[], answers: Answer[]): Report {
    const report: Report = {
      ...BASE_REPORT,
      summary: [...BASE_REPORT.summary] as [string, string, string],
      timeline: BASE_REPORT.timeline.map((item) => ({ ...item })),
      parties: BASE_REPORT.parties.map((item) => ({ ...item })),
      amounts: BASE_REPORT.amounts.map((item) => ({ ...item })),
      documents: BASE_REPORT.documents.map((item) => ({ ...item })),
      missingInfo: [...BASE_REPORT.missingInfo],
      suggestedQuestions: [...BASE_REPORT.suggestedQuestions],
      confidenceFlags: flags,
      originalTranscript: transcript.trim() || BASE_REPORT.originalTranscript,
      englishTranscript: BASE_REPORT.englishTranscript,
    };

    for (const answer of answers) {
      const said = answer.text.trim();
      if (!said) continue;
      if (answer.id === 'who') {
        report.parties = report.parties.map((party) => (party.role === 'landlord' ? { ...party, name: said } : party));
        report.missingInfo = report.missingInfo.filter((item) => !item.toLowerCase().includes('name'));
        report.summary = [report.summary[0], report.summary[1], `He says the landlord’s name is ${said}.`];
      } else if (answer.id === 'paid') {
        report.timeline.push({ when: said, event: 'Client said this is when the deposit was paid.', certainty: 'stated' });
        report.missingInfo = report.missingInfo.filter((item) => !item.toLowerCase().includes('date'));
      } else if (answer.id === 'notice') {
        report.documents.push({ name: said });
        report.missingInfo = report.missingInfo.filter((item) => !item.toLowerCase().includes('notice'));
      }
      report.originalTranscript = `${report.originalTranscript}\n${said}`;
      report.englishTranscript = `${report.englishTranscript}\n${said}`;
    }

    if (report.missingInfo.length === 0) {
      report.summary = [report.summary[0], report.summary[1], 'The follow-up answers are included in the client’s own words.'];
    }
    return report;
  },
};
