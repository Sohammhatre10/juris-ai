export type Urgency = 'low' | 'medium' | 'high';

export type CaseStatus = 'sent' | 'reviewing' | 'accepted' | 'in_progress' | 'resolved';
export type UserRole = 'client' | 'lawyer';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  areas: string[];
  languages: string[];
  years: number;
}

export interface TimelineItem {
  when: string;
  event: string;
  certainty: 'stated' | 'unclear';
}

export interface Report {
  summary: [string, string, string];
  timeline: TimelineItem[];
  parties: { role: string; name: string }[];
  amounts: { value: string; context: string }[];
  documents: { name: string }[];
  category: string;
  urgency: Urgency;
  emotionalTone: string;
  missingInfo: string[];
  suggestedQuestions: string[];
  originalTranscript: string;
  englishTranscript: string;
  confidenceFlags: string[];
}

export interface LawyerProfile {
  id: string;
  name: string;
  rating?: number;
  years: number;
  languages: string[];
  areas: string[];
  initials: string;
}

export interface CaseRecord {
  id: string;
  clientName: string;
  report: Report;
  status: CaseStatus;
  createdAt: string;
  lawyerId?: string;
  offlineSaved?: boolean;
  message?: string;
}

export interface FollowUp {
  id: string;
  prompt: string;
}
