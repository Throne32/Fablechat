export interface Role {
  id: number;
  name: string;
  avatar_url?: string;
  intro: string;
  worldview?: string;
  style?: string;
  boundaries?: string;
  created_at?: string;
  updated_at?: string;
  // 前端扩展字段
  avatar?: string;
  tagline?: string;
  themeColor?: string;
}

export interface Message {
  id: number | string; // 后端返回number，前端临时id可能是string
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
  createdAt?: string; // 兼容字段
  session_id?: number;
  role_id?: number;
}

export interface Session {
  id: number | string; // 后端返回number，前端可能用string
  role_id: number;
  roleId?: number | string; // 兼容字段
  title?: string | null;
  created_at?: string;
  updated_at?: string;
  updatedAt?: string; // 兼容字段
  role?: Role;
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
  // 兼容旧字段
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

// 群聊相关类型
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
}

export interface GroupChat {
  id: number;
  title: string;
  description?: string;
  created_at: string;
  updated_at?: string;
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