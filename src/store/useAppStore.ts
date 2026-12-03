import { create } from 'zustand';
import { ApiService } from '../services/api';
import type { Answer } from '../services/llm';
import type { CaseRecord, CaseStatus, Report, UserAccount, UserRole } from '../services/types';

interface Draft {
  transcript: string;
  flags: string[];
  answers: Answer[];
  lawyerIndex: number;
  offlineSaved: boolean;
  reportId: string | null;
  report: Report | null;
}

const emptyDraft = (): Draft => ({
  transcript: '',
  flags: [],
  answers: [],
  lawyerIndex: 0,
  offlineSaved: false,
  reportId: null,
  report: null,
});

interface AppState {
  authUser: UserAccount | null;
  authLoading: boolean;
  authError: string;
  language: 'English' | 'Hindi' | 'Hinglish';
  online: boolean;
  lawyerOnline: boolean;
  draft: Draft;
  clientCases: CaseRecord[];
  lawyerCases: CaseRecord[];
  initializeAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    areas: string[];
    languages: string[];
    years: number;
  }) => Promise<void>;
  logout: () => Promise<void>;
  setLanguage: (language: AppState['language']) => void;
  setLawyerOnline: (online: boolean) => void;
  setOnline: (online: boolean) => void;
  setDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  answerQuestion: (answer: Answer) => void;
  nextLawyer: () => void;
  createReport: (transcript: string) => Promise<void>;
  refreshCases: (search?: string) => Promise<void>;
  publishCase: (lawyerId: string) => Promise<string>;
  updateLawyerCase: (id: string, status: CaseStatus, message?: string) => Promise<void>;
  sendClientMessage: (id: string, message: string) => Promise<void>;
  declineCase: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  authUser: null,
  authLoading: true,
  authError: '',
  language: 'Hinglish',
  online: true,
  lawyerOnline: true,
  draft: emptyDraft(),
  clientCases: [],
  lawyerCases: [],
  initializeAuth: async () => {
    try {
      const session = await ApiService.loadSession();
      set({ authUser: session?.user ?? null, authError: '' });
    } catch (reason) {
      set({ authUser: null, authError: reason instanceof Error ? reason.message : 'Could not restore your sign-in session.' });
    } finally {
      set({ authLoading: false });
    }
  },
  login: async (email, password) => {
    const session = await ApiService.login(email, password);
    set({ authUser: session.user, authError: '' });
  },
  register: async (input) => {
    const session = await ApiService.register(input);
    set({ authUser: session.user, authError: '' });
  },
  logout: async () => {
    await ApiService.logout();
    set({ authUser: null, authError: '', clientCases: [], lawyerCases: [], draft: emptyDraft() });
  },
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
  createReport: async (transcript) => {
    const result = await ApiService.generateReport(transcript);
    set({ draft: { ...get().draft, transcript, reportId: result.id, report: result.report } });
  },
  refreshCases: async (search) => {
    const result = await ApiService.cases(search);
    if (get().authUser?.role === 'lawyer') {
      set({ lawyerCases: result.cases });
    } else {
      set({ clientCases: result.cases });
    }
  },
  publishCase: async (lawyerId) => {
    const reportId = get().draft.reportId;
    if (!reportId) throw new Error('Generate the report before sending it to a lawyer.');
    const result = await ApiService.createCase(reportId, lawyerId);
    return result.caseId;
  },
  updateLawyerCase: async (id, status, message) => {
    await ApiService.updateCaseStatus(id, status, message);
    const map = (item: CaseRecord) =>
      item.id === id ? { ...item, status, message: message ?? item.message } : item;
    set({
      lawyerCases: get().lawyerCases.map(map),
      clientCases: get().clientCases.map(map),
    });
  },
  sendClientMessage: async (id, message) => {
    await ApiService.sendClientMessage(id, message);
    const map = (item: CaseRecord) => item.id === id ? { ...item, message } : item;
    set({ clientCases: get().clientCases.map(map) });
  },
  declineCase: async (id) => {
    await ApiService.declineCase(id);
    set({ lawyerCases: get().lawyerCases.filter((item) => item.id !== id) });
  },
}));
