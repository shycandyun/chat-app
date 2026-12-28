import React from 'react';
import {
  Download,
  Hash,
  Moon,
  Pin,
  Plus,
  Search,
  Smartphone,
  Sun,
} from 'lucide-react';
import type { Channel, Message } from '../types';
import { CHANNEL_COLOR_STYLES, formatListTime } from '../utils';

interface ChannelListProps {
  channels: Channel[];
  messages: Message[];
  activeChannelId: string;
  darkMode: boolean;
  globalQuery: string;
  onGlobalQueryChange: (q: string) => void;
  onSelectChannel: (id: string) => void;
  onNewChannel: () => void;
  onToggleDark: () => void;
  onOpenSettings: () => void;
  onJumpGlobalMessage: (channelId: string, messageId: string) => void;
}

export const ChannelList: React.FC<ChannelListProps> = ({
  channels,
  messages,
  activeChannelId,
  darkMode,
  globalQuery,
  onGlobalQueryChange,
  onSelectChannel,
  onNewChannel,
  onToggleDark,
  onOpenSettings,
  onJumpGlobalMessage,
}) => {
  const sortedChannels = [...channels].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

  const lastMessageByChannel = new Map<string, Message>();
  const countByChannel = new Map<string, number>();
  const tagCounts = new Map<string, number>();

  for (const m of messages) {
    countByChannel.set(m.channelId, (countByChannel.get(m.channelId) ?? 0) + 1);
    const prev = lastMessageByChannel.get(m.channelId);
    if (!prev || m.createdAt > prev.createdAt) {
      lastMessageByChannel.set(m.channelId, m);
    }
    for (const t of m.tags) {
      tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
    }
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const trimmedQuery = globalQuery.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? messages
        .filter((m) => {
          const textMatch = m.content.toLowerCase().includes(trimmedQuery);
          const tagMatch = m.tags.some((t) => `#${t}`.toLowerCase().includes(trimmedQuery));
          return textMatch || tagMatch;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 40)
    : [];

  const channelMap = new Map(channels.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col h-full bg-[#f5f5f7] dark:bg-[#0d0d10]">
      {/* Header */}
      <header className="safe-top ios-glass sticky top-0 z-20 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              微
            </div>
            <div>
              <h1 className="text-[18px] font-bold tracking-tight leading-none">微记</h1>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                {messages.length} 条记录 · 本地离线可用
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="切换深浅模式"
              className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition"
            >
              {darkMode ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="备份与 iPhone 安装指南"
              className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition"
            >
              <Download className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={onNewChannel}
              aria-label="新建频道"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-emerald-500 text-white shadow-sm hover:bg-emerald-600 active:scale-95 transition"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Search Input */}
        <div className="px-4 pb-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => onGlobalQueryChange(e.target.value)}
              placeholder="全局搜索记录或 #标签..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] text-[14px] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition"
            />
          </div>

          {/* Quick Tag Chips */}
          {topTags.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar">
              {topTags.map(([tag, count]) => {
                const active = trimmedQuery === `#${tag.toLowerCase()}`;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onGlobalQueryChange(active ? '' : `#${tag}`)}
                    className={`shrink-0 inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[12px] font-medium transition active:scale-95 ${
                      active
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white dark:bg-white/[0.08] text-gray-600 dark:text-gray-300 border border-black/[0.05] dark:border-white/[0.06]'
                    }`}
                  >
                    <Hash className="w-3 h-3 opacity-70" />
                    <span>{tag}</span>
                    <span className="opacity-55 text-[11px] ml-0.5">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Main Scroll Area: Search Results or Channel List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {trimmedQuery ? (
          <div>
            <div className="px-2 py-1.5 text-[12px] font-medium text-gray-500 dark:text-gray-400">
              找到 {searchResults.length} 条匹配记录
            </div>
            {searchResults.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">
                没有找到包含 “{globalQuery}” 的记录
              </div>
            ) : (
              <div className="space-y-1.5">
                {searchResults.map((msg) => {
                  const ch = channelMap.get(msg.channelId);
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => onJumpGlobalMessage(msg.channelId, msg.id)}
                      className="w-full text-left p-3 rounded-2xl bg-white dark:bg-[#17181d] border border-black/[0.05] dark:border-white/[0.06] hover:border-emerald-500/40 active:scale-[0.99] transition"
                    >
                      <div className="flex items-center justify-between text-[12px] text-gray-500 dark:text-gray-400 mb-1">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          {ch?.emoji} {ch?.name ?? '未命名频道'}
                        </span>
                        <span>{formatListTime(msg.createdAt)}</span>
                      </div>
                      <p className="text-[14px] text-gray-800 dark:text-gray-100 line-clamp-2 break-words">
                        {msg.content || `[${msg.attachments.length} 张图片]`}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          sortedChannels.map((ch) => {
            const lastMsg = lastMessageByChannel.get(ch.id);
            const count = countByChannel.get(ch.id) ?? 0;
            const isSelected = ch.id === activeChannelId;
            const colorStyle = CHANNEL_COLOR_STYLES[ch.color];

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch.id)}
                className={`w-full text-left px-3 py-3 rounded-2xl flex items-center gap-3 transition active:scale-[0.99] ${
                  isSelected
                    ? 'bg-white dark:bg-[#1b1d24] shadow-[0_2px_10px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.05] dark:ring-white/[0.08]'
                    : 'hover:bg-white/70 dark:hover:bg-white/[0.04]'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-[16px] flex items-center justify-center text-[22px] shrink-0 ${colorStyle.badge}`}
                >
                  {ch.emoji}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-[15.5px] truncate">{ch.name}</span>
                      {ch.pinned && (
                        <Pin className="w-3 h-3 text-amber-500 fill-current shrink-0" />
                      )}
                    </div>
                    <span className="text-[11.5px] text-gray-400 shrink-0">
                      {lastMsg ? formatListTime(lastMsg.createdAt) : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-[13px] text-gray-500 dark:text-gray-400 truncate">
                      {lastMsg
                        ? lastMsg.content.replace(/\n+/g, ' ') || `[图片 × ${lastMsg.attachments.length}]`
                        : ch.description || '还没有记录，点进来发第一条吧'}
                    </p>
                    {count > 0 && (
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-gray-500 dark:text-gray-400 shrink-0">
                        {count}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Bottom iPhone Tip Bar */}
      <div className="safe-bottom px-3 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#17181d] border border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-left hover:border-emerald-500/30 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[13px] font-semibold">添加到 iPhone 主屏幕 / 导出备份</div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                全屏无地址栏 · 支持 Markdown 与 JSON
              </div>
            </div>
          </div>
          <span className="text-[12px] text-emerald-600 dark:text-emerald-400 font-medium">查看</span>
        </button>
      </div>
    </div>
  );
};
