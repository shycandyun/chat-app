import Dexie, { type Table } from 'dexie';
import type { BackupPayload, Channel, Message } from './types';
import { extractTags } from './utils';

class ChatNoteDB extends Dexie {
  channels!: Table<Channel, string>;
  messages!: Table<Message, string>;

  constructor() {
    super('ChatNotePWADB');
    this.version(1).stores({
      channels: 'id, pinned, updatedAt, createdAt',
      messages: 'id, channelId, createdAt, updatedAt, pinned, *tags',
    });
  }
}

export const db = new ChatNoteDB();

let seedPromise: Promise<void> | null = null;

export function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = db.transaction('rw', db.channels, db.messages, async () => {
      const count = await db.channels.count();
      if (count > 0) return;

      const now = Date.now();
      const channels: Channel[] = [
        {
          id: 'inbox',
          name: '随手记',
          emoji: '💬',
          description: '像发微信一样，随时丢进来想法和片段',
          color: 'emerald',
          pinned: true,
          createdAt: now - 300000,
          updatedAt: now,
        },
        {
          id: 'todo',
          name: '待办清单',
          emoji: '✅',
          description: '用 - [ ] 记任务，在气泡里直接勾选完成',
          color: 'sky',
          pinned: true,
          createdAt: now - 250000,
          updatedAt: now - 120000,
        },
        {
          id: 'ideas',
          name: '灵感碎片',
          emoji: '💡',
          description: '读书摘录、产品点子、突然想到的词句',
          color: 'amber',
          pinned: false,
          createdAt: now - 200000,
          updatedAt: now - 200000,
        },
        {
          id: 'journal',
          name: '日常日记',
          emoji: '🌙',
          description: '记录今天发生的小事和心情',
          color: 'violet',
          pinned: false,
          createdAt: now - 150000,
          updatedAt: now - 150000,
        },
      ];

      const welcomeMsg1 =
        '欢迎来到「微记」👋 就像给自己发微信一样，在底部直接输入就能秒记。\n试试加上 #灵感 或 #阅读 标签，点击标签就能一键筛选。';
      const welcomeMsg2 =
        '也可以在一条消息里直接写待办清单，点前面圆圈就能实时打勾：\n- [ ] 在 Safari 里点「分享 → 添加到主屏幕」\n- [ ] 发一条自己的随手记\n- [x] 本地离线存储已自动开启 #使用指南';
      const welcomeMsg3 =
        '点任意一条消息气泡可以「引用回复」，把后续补充的想法串成一条线索。所有数据默认存在你的设备本地，右上角随时可导出 Markdown / JSON 备份。';

      const messages: Message[] = [
        {
          id: 'welcome-1',
          channelId: 'inbox',
          content: welcomeMsg1,
          tags: extractTags(welcomeMsg1),
          attachments: [],
          pinned: false,
          createdAt: now - 90000,
          updatedAt: now - 90000,
        },
        {
          id: 'welcome-2',
          channelId: 'inbox',
          content: welcomeMsg2,
          tags: extractTags(welcomeMsg2),
          attachments: [],
          pinned: true,
          createdAt: now - 45000,
          updatedAt: now - 45000,
        },
        {
          id: 'welcome-3',
          channelId: 'inbox',
          content: welcomeMsg3,
          tags: extractTags(welcomeMsg3),
          attachments: [],
          replyToId: 'welcome-1',
          pinned: false,
          createdAt: now - 10000,
          updatedAt: now - 10000,
        },
        {
          id: 'todo-welcome-1',
          channelId: 'todo',
          content: '本周计划 #工作\n- [ ] 整理聊天式记录 App 需求\n- [ ] 在 iPhone 主屏幕上试用一周',
          tags: ['工作'],
          attachments: [],
          pinned: false,
          createdAt: now - 120000,
          updatedAt: now - 120000,
        },
      ];

      await db.channels.bulkPut(channels);
      await db.messages.bulkPut(messages);
    });
  }
  return seedPromise;
}

export async function exportBackupJSON(): Promise<string> {
  const [channels, messages] = await Promise.all([
    db.channels.toArray(),
    db.messages.orderBy('createdAt').toArray(),
  ]);
  const payload: BackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    channels,
    messages,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importBackupJSON(raw: string): Promise<{ channels: number; messages: number }> {
  const parsed = JSON.parse(raw) as Partial<BackupPayload>;
  if (!Array.isArray(parsed.channels) || !Array.isArray(parsed.messages)) {
    throw new Error('备份文件格式不正确，缺少 channels 或 messages 字段');
  }
  await db.transaction('rw', db.channels, db.messages, async () => {
    await db.channels.bulkPut(parsed.channels as Channel[]);
    await db.messages.bulkPut(parsed.messages as Message[]);
  });
  return {
    channels: parsed.channels.length,
    messages: parsed.messages.length,
  };
}

export async function exportMarkdown(channelId?: string): Promise<string> {
  const channels = channelId
    ? (await db.channels.where('id').equals(channelId).toArray())
    : await db.channels.orderBy('createdAt').toArray();

  const lines: string[] = [
    `# 微记导出记录`,
    ``,
    `> 导出时间：${new Date().toLocaleString('zh-CN')}`,
    ``,
  ];

  for (const ch of channels) {
    const msgs = await db.messages.where('channelId').equals(ch.id).sortBy('createdAt');
    lines.push(`## ${ch.emoji} ${ch.name} (${msgs.length} 条)`);
    lines.push('');
    for (const m of msgs) {
      const time = new Date(m.createdAt).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const pinMark = m.pinned ? ' 📌' : '';
      lines.push(`### ${time}${pinMark}`);
      if (m.content.trim()) {
        lines.push(m.content);
      }
      if (m.attachments.length > 0) {
        lines.push(`*[包含 ${m.attachments.length} 张图片]*`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}
