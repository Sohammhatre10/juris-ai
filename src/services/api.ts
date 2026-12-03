import { fetch } from 'expo/fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { CaseRecord, LawyerProfile, Report, UserAccount, UserRole } from './types';

const SESSION_KEY = 'saarthi.session';
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

export interface Session {
  token: string;
  user: UserAccount;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;

async function getStoredSession(): Promise<string | null> {
  if (Platform.OS === 'web') return AsyncStorage.getItem(SESSION_KEY);
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(SESSION_KEY);
}

async function storeSession(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(SESSION_KEY, value);
    return;
  }
  const SecureStore = await import('expo-secure-store');
  await SecureStore.setItemAsync(SESSION_KEY, value);
}

async function removeStoredSession(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(SESSION_KEY);
    return;
  }
  const SecureStore = await import('expo-secure-store');
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) {
    throw new Error('Set EXPO_PUBLIC_API_URL in the app .env file to connect to the Saarthi API.');
  }
  const headers = new Headers(init.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') message = body.error;
    } catch {
      // The response may not contain JSON.
    }
    const requestId = response.headers.get('x-request-id');
    if (requestId) message += ` (Request ID: ${requestId})`;
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const ApiService = {
  async loadSession(): Promise<Session | null> {
    const saved = await getStoredSession();
    if (!saved) return null;
    let session: Session;
    try {
      session = JSON.parse(saved) as Session;
    } catch {
      await removeStoredSession();
      return null;
    }
    accessToken = session.token;
    try {
      const response = await request<{ user: UserAccount }>('/auth/me');
      const updated = { ...session, user: response.user };
      await storeSession(JSON.stringify(updated));
      return updated;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await ApiService.logout();
        return null;
      }
      return session;
    }
  },

  async login(email: string, password: string): Promise<Session> {
    return ApiService.saveSession(await request<Session>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }));
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    areas: string[];
    languages: string[];
    years: number;
  }): Promise<Session> {
    return ApiService.saveSession(await request<Session>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }));
  },

  async saveSession(session: Session): Promise<Session> {
    accessToken = session.token;
    await storeSession(JSON.stringify(session));
    return session;
  },

  async logout(): Promise<void> {
    accessToken = null;
    await removeStoredSession();
  },

  lawyers(search = ''): Promise<{ lawyers: LawyerProfile[] }> {
    const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return request(`/lawyers${query}`);
  },

  cases(search = ''): Promise<{ cases: CaseRecord[] }> {
    const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return request(`/cases${query}`);
  },

  async transcribe(uri: string): Promise<string> {
    const form = new FormData();
    if (Platform.OS === 'web') {
      const fileResponse = await fetch(uri);
      if (!fileResponse.ok) throw new Error('Could not read the recorded audio.');
      const audio = await fileResponse.blob();
      const extension = audio.type.split('/')[1] || 'webm';
      form.append('audio', audio, `recording.${extension}`);
    } else {
      const { File } = await import('expo-file-system');
      form.append('audio', new File(uri));
    }
    const response = await request<{ transcript: string }>('/transcriptions', { method: 'POST', body: form });
    return response.transcript;
  },

  generateReport(transcript: string): Promise<{ id: string; report: Report }> {
    return request('/reports', { method: 'POST', body: JSON.stringify({ transcript }) });
  },

  createCase(reportId: string, lawyerId: string): Promise<{ caseId: string }> {
    return request('/cases', { method: 'POST', body: JSON.stringify({ reportId, lawyerId }) });
  },

  updateCaseStatus(id: string, status: CaseRecord['status'], message?: string): Promise<void> {
    return request(`/cases/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, message }),
    });
  },

  sendClientMessage(id: string, message: string): Promise<void> {
    return request(`/cases/${encodeURIComponent(id)}/message`, {
      method: 'PATCH',
      body: JSON.stringify({ message }),
    });
  },

  declineCase(id: string): Promise<void> {
    return request(`/cases/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
