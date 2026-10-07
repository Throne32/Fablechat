export interface Role {
  id: number | string;
  name: string;
  avatar_url?: string;
  intro: string;
  worldview?: string;
  style?: string;
  boundaries?: string;
  created_at?: string;
  updated_at?: string;
  user_id?: string | null;
  // Presentation-only fields.
  avatar?: string;
  tagline?: string;
  themeColor?: string;
}

export interface Message {
  id: number | string; // Persisted IDs are numeric; optimistic messages use string IDs.
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
  createdAt?: string; // Legacy client field.
  session_id?: number;
  role_id?: number;
  user_id?: string;
}

export interface Session {
  id: number | string; // Persisted IDs are numeric; route values may be strings.
  role_id: number;
  roleId?: number | string; // Legacy client field.
  title?: string | null;
  created_at?: string;
  updated_at?: string;
  updatedAt?: string; // Legacy client field.
  role?: Role;
  role_name?: string;
  user_id?: string;
  messages?: Message[];
}

export interface SessionDetail extends Session {
  messages: Message[];
}

export interface DebugState {
  current_role_id?: number | null;
  context_turns: number;
  truncated: boolean;
  last_latency_ms?: number | null;
  last_status?: string | null;
  // Legacy diagnostics fields.
  role?: string;
  contextRounds?: number;
  isTruncated?: boolean;
  lastLatencyMs?: number;
  lastStatusCode?: number;
  totalRequests?: number;
  totalTokens?: number;
}

export interface StreamChunk {
  text?: string;
  message_id?: string;
  detail?: string;
}

export type Theme = 'dark' | 'light';

// Ensemble chat types.
export interface GroupChatSessionInfo {
  session_id: number;
  role_id: number;
  role_name: string;
  role_avatar?: string;
  join_order: number;
}

export interface GroupChatMessage {
  id: number;
  group_chat_id: number;
  session_id?: number;
  role_id?: number;
  role_name?: string;
  role_avatar?: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  user_id?: string;
}

export interface GroupChat {
  id: number;
  title: string;
  description?: string;
  created_at: string;
  updated_at?: string;
  user_id?: string;
}

export interface GroupChatDetail extends GroupChat {
  sessions: GroupChatSessionInfo[];
  messages: GroupChatMessage[];
}

export interface GroupChatStreamEvent {
  type: 'user_message' | 'agent_start' | 'agent_chunk' | 'agent_complete' | 'all_complete';
  role_id?: number;
  role_name?: string;
  content?: string;
  chunk?: string;
  error?: string;
}
