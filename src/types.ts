export type ChannelColor = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'slate';

export interface Channel {
  id: string;
  name: string;
  emoji: string;
  description?: string;
  color: ChannelColor;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface MessageAttachment {
  id: string;
  type: 'image';
  dataUrl: string;
  width?: number;
  height?: number;
}

export interface Message {
  id: string;
  channelId: string;
  content: string;
  tags: string[];
  attachments: MessageAttachment[];
  replyToId?: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface BackupPayload {
  version: 1;
  exportedAt: number;
  channels: Channel[];
  messages: Message[];
}

export interface AppearanceSettings {
  bubbleColorMode: 'custom' | 'channel';
  bubbleColor: string;
  fontSize: number;
}
