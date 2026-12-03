import type { Attachment, DataContextEntry, SourceReference } from '../ai/attachments';
import type { AIUsage, AITask } from '../ai/types';
import type { ChatExcelFile, PublicChatExcelFile } from './excel';
import type { ChatImage } from './images';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessageMeta {
  model?: string;
  provider?: string;
  task?: AITask;
  fallbackUsed?: boolean;
  durationMs?: number;
  iterations?: number;
  toolsUsed?: string[];
  usage?: AIUsage;
  complete?: boolean;
  error?: boolean;
}

export interface ChatMessageRecord {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  attachments?: Attachment[];
  sources?: SourceReference[];
  images?: ChatImage[];
  files?: ChatExcelFile[];
  meta?: ChatMessageMeta;
}

export interface ConversationRecord {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageRecord[];
  dataContext?: DataContextEntry[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  preview?: string;
}

export interface PublicChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  attachments?: Attachment[];
  sources?: SourceReference[];
  images?: ChatImage[];
  files?: PublicChatExcelFile[];
  meta?: ChatMessageMeta;
}

export interface PublicConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: PublicChatMessage[];
}
