import type {
  GroupChat,
  GroupChatDetail,
  GroupChatStreamEvent,
  Role,
  Session,
  SessionDetail,
} from './types';
import { supabase } from './lib/supabase';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL
  || (SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/fablechat/api` : 'http://localhost:54321/functions/v1/fablechat/api');

const apiHeaders = async (): Promise<HeadersInit> => {
  const { data } = await supabase.auth.getSession();
  return {
    'Content-Type': 'application/json',
    ...(SUPABASE_KEY ? { apikey: SUPABASE_KEY } : {}),
    ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
  };
};

const normaliseRole = (role: Role): Role => ({ ...role, avatar: role.avatar_url || role.avatar });
const normaliseSession = (session: Session): Session => ({
  ...session,
  roleId: session.role_id,
  role: session.role ? normaliseRole(session.role) : session.role,
  messages: session.messages?.map((message) => ({ ...message, role: message.role || (message as any).sender })),
});

const normaliseStreamError = (message: string) => {
  if (/503|high demand|temporarily busy|UNAVAILABLE/i.test(message)) {
    return 'Gemini is temporarily busy. Please wait a moment and try again.';
  }
  if (/429|request limit|quota/i.test(message)) {
    return 'Gemini\'s request limit was reached. Please wait a moment and try again.';
  }
  return message;
};

export type AdminOverview = {
  admin_email: string;
  generated_at: string;
  gemini_configured: boolean;
  users: number;
  characters: number;
  starter_templates: number;
  dialogues: number;
  messages: number;
  ensembles: number;
  ensemble_messages: number;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...(await apiHeaders()), ...options?.headers },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.detail || `Request failed (${response.status})`);
  }
  return response.json();
}

export const api = {
  getRoles: async () => (await request<Role[]>('/roles')).map(normaliseRole),
  getRole: async (id: string | number) => normaliseRole(await request<Role>(`/roles/${id}`)),
  createRole: (data: Omit<Role, 'id'>) => request<Role>('/roles', { method: 'POST', body: JSON.stringify(data) }),
  updateRole: (id: string | number, data: Partial<Omit<Role, 'id' | 'user_id'>>) =>
    request<Role>(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRole: (id: string | number) => request(`/roles/${id}`, { method: 'DELETE' }),
  getSessions: async () => (await request<Session[]>('/sessions')).map(normaliseSession),
  createSession: async (roleId: string | number) => normaliseSession(await request<Session>('/sessions', {
    method: 'POST', body: JSON.stringify({ role_id: Number(roleId) }),
  })),
  getSessionDetail: async (id: string | number) => normaliseSession(await request<SessionDetail>(`/sessions/${id}`)) as SessionDetail,
  clearSession: (id: string | number) => request(`/sessions/${id}/clear`, { method: 'POST' }),
  deleteSession: (id: string | number) => request(`/sessions/${id}`, { method: 'DELETE' }),
  getSessionStats: (id: string | number) => request(`/sessions/${id}/stats`),
  getGroupChats: () => request<GroupChat[]>('/group-chats'),
  createGroupChat: (data: { title: string; description?: string; session_ids: number[] }) =>
    request<GroupChatDetail>('/group-chats', { method: 'POST', body: JSON.stringify(data) }),
  getGroupChatDetail: (id: string | number) => request<GroupChatDetail>(`/group-chats/${id}`),
  deleteGroupChat: (id: string | number) => request(`/group-chats/${id}`, { method: 'DELETE' }),
  addGroupChatMember: (groupId: string | number, sessionId: string | number) =>
    request(`/group-chats/${groupId}/members?session_id=${sessionId}`, { method: 'POST' }),
  removeGroupChatMember: (groupId: string | number, sessionId: string | number) =>
    request(`/group-chats/${groupId}/members/${sessionId}`, { method: 'DELETE' }),
  getAdminOverview: () => request<AdminOverview>('/admin/overview'),
};

function streamSSE(
  path: string,
  onEvent: (event: any, eventName?: string) => void,
  onError: (message: string) => void,
  onClose?: () => void,
) {
  const controller = new AbortController();
  let settled = false;
  const timeout = window.setTimeout(() => {
    if (settled) return;
    settled = true;
    controller.abort();
    onError('The response took too long. Please try again.');
  }, 60_000);
  apiHeaders().then((headers) => fetch(`${API_BASE}${path}`, { signal: controller.signal, headers }))
    .then(async (response) => {
      if (!response.ok || !response.body) throw new Error(`Stream failed (${response.status})`);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';
        for (const frame of frames) {
          let eventName = '';
          let data = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            if (line.startsWith('data:')) data += line.slice(5).trim();
          }
          if (!data) continue;
          const payload = JSON.parse(data);
          if (eventName === 'error' || payload.error) onError(normaliseStreamError(payload.detail || payload.error));
          else onEvent(payload, eventName);
        }
      }
      settled = true;
      window.clearTimeout(timeout);
      onClose?.();
    })
    .catch((error) => {
      window.clearTimeout(timeout);
      if (!settled && error.name !== 'AbortError') {
        settled = true;
        onError(normaliseStreamError(error.message || 'Stream failed'));
      }
    });
  return () => {
    settled = true;
    window.clearTimeout(timeout);
    controller.abort();
  };
}

export async function streamMessage(
  sessionId: string | number,
  message: string,
  onToken: (token: string) => void,
  onDone: (messageId?: string) => void,
  onError: (message: string) => void,
) {
  let completed = false;
  return streamSSE(`/sessions/${sessionId}/stream?message=${encodeURIComponent(message)}`, (payload, name) => {
    if (name === 'token' || payload.text) onToken(payload.text || '');
    if (name === 'done' || payload.message_id) {
      completed = true;
      onDone(payload.message_id);
    }
  }, onError, () => {
    if (!completed) onError('The response ended before it completed. Please try again.');
  });
}

export async function streamGroupChat(
  groupId: string | number,
  message: string,
  onEvent: (event: GroupChatStreamEvent) => void,
  onError: (message: string) => void,
) {
  return streamSSE(`/group-chats/${groupId}/stream?message=${encodeURIComponent(message)}`, onEvent, onError);
}

export async function streamAutoChat(
  groupId: string | number,
  message: string,
  maxTurns: number,
  onEvent: (event: GroupChatStreamEvent) => void,
  onError: (message: string) => void,
) {
  return streamSSE(`/group-chats/${groupId}/auto-chat?initial_message=${encodeURIComponent(message)}&max_turns=${maxTurns}`, onEvent, onError);
}
