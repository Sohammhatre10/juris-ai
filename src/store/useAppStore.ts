import { create } from 'zustand';
import { CLIENT_HISTORY, CLIENT_NAME, LAWYER_CASES, LAWYERS } from '../services/mockData';
import { LlmService, type Answer } from '../services/llm';
import { CaseRecord, CaseStatus } from '../services/types';

interface Draft {
  transcript: string;
  flags: string[];
  answers: Answer[];
  lawyerIndex: number;
  offlineSaved: boolean;
}

const emptyDraft = (): Draft => ({
  transcript: '',
  flags: [],
  answers: [],
  lawyerIndex: 0,
  offlineSaved: false,
});

interface AppState {
  mode: 'client' | 'lawyer';
  clientName: string;
  language: 'English' | 'Hindi' | 'Hinglish';
  online: boolean;
  lawyerOnline: boolean;
  draft: Draft;
  clientCases: CaseRecord[];
  lawyerCases: CaseRecord[];
  setMode: (mode: 'client' | 'lawyer') => void;
  setLanguage: (language: AppState['language']) => void;
  setLawyerOnline: (online: boolean) => void;
  setOnline: (online: boolean) => void;
  setDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  answerQuestion: (answer: Answer) => void;
  nextLawyer: () => void;
  publishCase: () => string;
  updateLawyerCase: (id: string, status: CaseStatus, message?: string) => void;
  declineCase: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  mode: 'client',
  clientName: CLIENT_NAME,
  language: 'Hinglish',
  online: true,
  lawyerOnline: true,
  draft: emptyDraft(),
  clientCases: CLIENT_HISTORY,
  lawyerCases: LAWYER_CASES,
  setMode: (mode) => set({ mode }),
  setLanguage: (language) => set({ language }),
  setLawyerOnline: (lawyerOnline) => set({ lawyerOnline }),
  setOnline: (online) => set({ online }),
  setDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),
  resetDraft: () => set({ draft: emptyDraft() }),
  answerQuestion: (answer) => {
    const draft = get().draft;
    const answers = [...draft.answers.filter((item) => item.id !== answer.id), answer];
    set({ draft: { ...draft, answers } });
  },
  nextLawyer: () => {
    const draft = get().draft;
    set({ draft: { ...draft, lawyerIndex: draft.lawyerIndex + 1 } });
  },
  publishCase: () => {
    const { draft, clientName, online } = get();
    const report = LlmService.build(draft.transcript, draft.flags, draft.answers);
    const id = `live-${Date.now()}`;
    const record: CaseRecord = {
      id,
      clientName,
      report,
      status: 'sent',
      createdAt: new Date().toISOString(),
      lawyerId: LAWYERS[draft.lawyerIndex % LAWYERS.length].id,
      offlineSaved: !online || draft.offlineSaved,
    };
    set({
      clientCases: [record, ...get().clientCases],
      lawyerCases: [record, ...get().lawyerCases],
    });
    return id;
  },
  updateLawyerCase: (id, status, message) => {
    const map = (item: CaseRecord) => (item.id === id ? { ...item, status, message: message ?? item.message, lawyerId: item.lawyerId || 'meera' } : item);
    set({
      lawyerCases: get().lawyerCases.map(map),
      clientCases: get().clientCases.map(map),
    });
  },
  declineCase: (id) => {
    set({ lawyerCases: get().lawyerCases.filter((item) => item.id !== id) });
  },
}));
