import { create } from 'zustand';
import { API_URL, ApiError, apiRequest } from '../services/api';
import { CLIENT_HISTORY, LAWYER_CASES, LAWYERS } from '../services/mockData';
import { LlmService, type Answer } from '../services/llm';
import { clearSession, readSession, writeSession } from '../services/sessionStorage';
import { CaseRecord, CaseStatus, Report } from '../services/types';

export interface Session {
  token: string;
  name: string;
  email: string;
  role: 'client' | 'lawyer';
}

interface Draft {
  transcript: string;
  flags: string[];
  answers: Answer[];
  lawyerIndex: number;
  offlineSaved: boolean;
  report?: Report;
}

const emptyDraft = (): Draft => ({
  transcript: '',
  flags: [],
  answers: [],
  lawyerIndex: 0,
  offlineSaved: false,
});

interface AppState {
  session: Session | null;
  hydrated: boolean;
  clientName: string;
  language: 'English' | 'Hindi' | 'Hinglish';
  online: boolean;
  lawyerOnline: boolean;
  draft: Draft;
  clientCases: CaseRecord[];
  lawyerCases: CaseRecord[];
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setLanguage: (language: AppState['language']) => void;
  setLawyerOnline: (online: boolean) => void;
  setOnline: (online: boolean) => void;
  setDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
  answerQuestion: (answer: Answer) => void;
  nextLawyer: () => void;
  publishCase: () => Promise<string>;
  updateLawyerCase: (id: string, status: CaseStatus, message?: string) => void;
  declineCase: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  session: null,
  hydrated: false,
  clientName: '',
  language: 'Hinglish',
  online: true,
  lawyerOnline: true,
  draft: emptyDraft(),
  clientCases: CLIENT_HISTORY,
  lawyerCases: LAWYER_CASES,
  hydrate: async () => {
    const raw = await readSession();
    if (!raw) {
      set({ session: null, hydrated: true });
      return;
    }
    try {
      const saved = JSON.parse(raw) as Session;
      if (!saved.token || (saved.role !== 'client' && saved.role !== 'lawyer')) throw new Error('bad session');
      try {
        const me = await apiRequest<{ name: string; email: string; role: Session['role'] }>('/api/auth/me', { token: saved.token });
        const session = { ...saved, ...me };
        await writeSession(JSON.stringify(session));
        set({ session, clientName: session.name, hydrated: true });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await clearSession();
          set({ session: null, clientName: '', hydrated: true });
          return;
        }
        set({ session: saved, clientName: saved.name, hydrated: true });
      }
    } catch {
      await clearSession();
      set({ session: null, hydrated: true });
    }
  },
  login: async (email, password) => {
    try {
      const result = await apiRequest<{ token: string; user: { name: string; email: string; role: Session['role'] } }>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      const session: Session = { token: result.token, ...result.user };
      await writeSession(JSON.stringify(session));
      set({ session, clientName: session.name });
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new Error(`Cannot reach the Saarthi server at ${API_URL}. Keep npm run server running, and use the same Wi-Fi as this computer.`);
    }
  },
  logout: async () => {
    await clearSession();
    set({ session: null, clientName: '', draft: emptyDraft() });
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
  publishCase: async () => {
    const { draft, clientName, online, session } = get();
    const built = await LlmService.build(session?.token, draft.transcript, draft.flags, draft.answers, draft.report);
    const report = built.report;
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
