import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  CheckSquare,
  ChevronLeft,
  Copy,
  CornerUpLeft,
  Hash,
  Image as ImageIcon,
  Palette,
  Pencil,
  Pin,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  db,
  ensureSeedData,
  exportBackupJSON,
  exportMarkdown,
  importBackupJSON,
} from './db';
import type {
  AppearanceSettings,
  Channel,
  ChannelColor,
  Message,
  MessageAttachment,
} from './types';
import {
  CHANNEL_COLOR_STYLES,
  compressImageFile,
  createId,
  downloadTextFile,
  extractTags,
  formatDateGroup,
  loadAppearance,
  saveAppearance,
} from './utils';
import { AppearanceModal } from './components/AppearanceModal';
import { ChannelList } from './components/ChannelList';
import { ChannelModal } from './components/ChannelModal';
import { MessageBubble } from './components/MessageBubble';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [ready, setReady] = useState(false);

  const [activeChannelId, setActiveChannelId] = useState<string>(() => {
    return localStorage.getItem('chatnote_last_channel') || 'inbox';
  });
  const [mobileView, setMobileView] = useState<'chat' | 'list'>('chat');

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('chatnote_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  // Composer state
  const [draft, setDraft] = useState('');
  const [pendingImages, setPendingImages] = useState<MessageAttachment[]>([]);
  const [replyTarget, setReplyTarget] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);

  // Filters & UI state
  const [globalQuery, setGlobalQuery] = useState('');
  const [showChannelSearch, setShowChannelSearch] = useState(false);
  const [channelQuery, setChannelQuery] = useState('');
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [onlyImages, setOnlyImages] = useState(false);

  const [actionSheetMsg, setActionSheetMsg] = useState<Message | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [previewImageSrc, setPreviewImageSrc] = useState<string | null>(null);

  const [channelModalTarget, setChannelModalTarget] = useState<'new' | Channel | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearance());
  const [toast, setToast] = useState<{ text: string; undoMsg?: Message } | null>(null);

  // iPhone visualViewport height tracking for smooth software keyboard handling
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, undoMsg?: Message) => {
    setToast({ text, undoMsg });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), undoMsg ? 4500 : 2200);
  }, []);

  useEffect(() => {
    saveAppearance(appearance);
  }, [appearance]);

  // Theme sync
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('chatnote_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('chatnote_theme', 'light');
    }
  }, [darkMode]);

  // iOS Safari visualViewport resize listener
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const handleResize = () => {
      setViewportHeight(vv.height);
      if (window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };
    handleResize();
    vv.addEventListener('resize', handleResize);
    vv.addEventListener('scroll', handleResize);
    return () => {
      vv.removeEventListener('resize', handleResize);
      vv.removeEventListener('scroll', handleResize);
    };
  }, []);

  // Load local IndexedDB data
  const reloadAll = useCallback(async () => {
    const [chList, msgList] = await Promise.all([
      db.channels.toArray(),
      db.messages.orderBy('createdAt').toArray(),
    ]);
    setChannels(chList);
    setMessages(msgList);
    return { chList, msgList };
  }, []);

  useEffect(() => {
    (async () => {
      await ensureSeedData();
      const { chList } = await reloadAll();
      if (chList.length > 0 && !chList.some((c) => c.id === activeChannelId)) {
        setActiveChannelId(chList[0].id);
      }
      setReady(true);
    })();
  }, [reloadAll]);

  useEffect(() => {
    if (activeChannelId) {
      localStorage.setItem('chatnote_last_channel', activeChannelId);
    }
  }, [activeChannelId]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0],
    [channels, activeChannelId]
  );

  const channelMessages = useMemo(() => {
    if (!activeChannel) return [];
    return messages.filter((m) => m.channelId === activeChannel.id);
  }, [messages, activeChannel]);

  const messageMap = useMemo(() => {
    const map = new Map<string, Message>();
    for (const m of messages) map.set(m.id, m);
    return map;
  }, [messages]);

  const channelTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of channelMessages) {
      for (const t of m.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [channelMessages]);

  const filteredMessages = useMemo(() => {
    const q = channelQuery.trim().toLowerCase();
    return channelMessages.filter((m) => {
      if (onlyPinned && !m.pinned) return false;
      if (onlyImages && m.attachments.length === 0) return false;
      if (activeTagFilter && !m.tags.includes(activeTagFilter)) return false;
      if (q) {
        const hitText = m.content.toLowerCase().includes(q);
        const hitTag = m.tags.some((t) => `#${t}`.toLowerCase().includes(q));
        if (!hitText && !hitTag) return false;
      }
      return true;
    });
  }, [channelMessages, onlyPinned, onlyImages, activeTagFilter, channelQuery]);

  const hasActiveFilter = Boolean(
    channelQuery.trim() || activeTagFilter || onlyPinned || onlyImages
  );

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [draft]);

  const scrollToBottom = useCallback((smooth = true) => {
    requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    });
  }, []);

  // Scroll to bottom when switching channels or initial load
  useEffect(() => {
    if (ready && activeChannel?.id) {
      scrollToBottom(false);
    }
  }, [ready, activeChannel?.id, scrollToBottom]);

  const clearChannelFilters = () => {
    setChannelQuery('');
    setActiveTagFilter(null);
    setOnlyPinned(false);
    setOnlyImages(false);
  };

  const handleSelectChannel = (id: string) => {
    setActiveChannelId(id);
    setMobileView('chat');
    setActionSheetMsg(null);
    setReplyTarget(null);
    setEditingMessage(null);
    clearChannelFilters();
    setShowChannelSearch(false);
  };

  const handleJumpToMessage = useCallback((msgId: string) => {
    setHighlightedMsgId(null);
    requestAnimationFrame(() => {
      const targetEl = document.getElementById(`msg-${msgId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(msgId);
        window.setTimeout(() => setHighlightedMsgId(null), 1300);
      } else {
        showToast('原消息可能已被筛选隐藏或删除');
      }
    });
  }, [showToast]);

  const handleJumpGlobalMessage = (channelId: string, messageId: string) => {
    setActiveChannelId(channelId);
    setMobileView('chat');
    clearChannelFilters();
    setShowChannelSearch(false);
    setGlobalQuery('');
    window.setTimeout(() => handleJumpToMessage(messageId), 120);
  };

  // Send or save edit
  const handleSend = async () => {
    if (!activeChannel) return;
    const text = draft.trim();
    if (!text && pendingImages.length === 0) return;

    const now = Date.now();
    const tags = extractTags(text);

    if (editingMessage) {
      const updated: Message = {
        ...editingMessage,
        content: text,
        tags,
        attachments: pendingImages,
        updatedAt: now,
      };
      await db.messages.put(updated);
      setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditingMessage(null);
      setDraft('');
      setPendingImages([]);
      showToast('已更新记录');
      return;
    }

    const newMsg: Message = {
      id: createId(),
      channelId: activeChannel.id,
      content: text,
      tags,
      attachments: pendingImages,
      replyToId: replyTarget?.id,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };

    await db.transaction('rw', db.messages, db.channels, async () => {
      await db.messages.add(newMsg);
      await db.channels.update(activeChannel.id, { updatedAt: now });
    });

    setMessages((prev) => [...prev, newMsg]);
    setChannels((prev) =>
      prev.map((c) => (c.id === activeChannel.id ? { ...c, updatedAt: now } : c))
    );
    setDraft('');
    setPendingImages([]);
    setReplyTarget(null);
    scrollToBottom(true);
  };

  const handleFilesSelected = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;

    try {
      const compressed = await Promise.all(list.slice(0, 6).map((f) => compressImageFile(f)));
      setPendingImages((prev) => [...prev, ...compressed].slice(0, 9));
    } catch {
      showToast('图片处理失败，请重试');
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      handleFilesSelected(imageFiles);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (!isCoarsePointer && e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + snippet + draft.slice(end);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  // Bubble actions
  const handleToggleTodoLine = async (msg: Message, lineIndex: number) => {
    const lines = msg.content.split('\n');
    const target = lines[lineIndex];
    if (target === undefined) return;
    lines[lineIndex] = target.replace(/^(\s*-\s*\[)([ xX])(\])/, (_, p1, mark, p3) => {
      return `${p1}${mark.toLowerCase() === 'x' ? ' ' : 'x'}${p3}`;
    });
    const nextContent = lines.join('\n');
    const updated: Message = {
      ...msg,
      content: nextContent,
      updatedAt: msg.updatedAt, // keep edited flag clean for simple checkbox toggle
    };
    await db.messages.put(updated);
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
  };

  const handleOpenMessageActions = (msg: Message) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActionSheetMsg(msg);
  };

  const handleTogglePin = async (msg: Message) => {
    const nextPinned = !msg.pinned;
    await db.messages.update(msg.id, { pinned: nextPinned });
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, pinned: nextPinned } : m))
    );
    setActionSheetMsg(null);
    showToast(nextPinned ? '已置顶记录' : '已取消置顶');
  };

  const handleDeleteMessage = async (msg: Message) => {
    await db.messages.delete(msg.id);
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    setActionSheetMsg(null);
    if (editingMessage?.id === msg.id) {
      setEditingMessage(null);
      setDraft('');
      setPendingImages([]);
    }
    if (replyTarget?.id === msg.id) {
      setReplyTarget(null);
    }
    showToast('已删除记录', msg);
  };

  const handleUndoDelete = async (msg: Message) => {
    await db.messages.put(msg);
    setMessages((prev) =>
      [...prev.filter((m) => m.id !== msg.id), msg].sort((a, b) => a.createdAt - b.createdAt)
    );
    setToast(null);
    showToast('已恢复记录');
  };

  const handleStartEdit = (msg: Message) => {
    setEditingMessage(msg);
    setReplyTarget(null);
    setDraft(msg.content);
    setPendingImages(msg.attachments);
    setActionSheetMsg(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleStartReply = (msg: Message) => {
    setReplyTarget(msg);
    setEditingMessage(null);
    setActionSheetMsg(null);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleCopyMessage = async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      showToast('已复制到剪贴板');
    } catch {
      showToast('复制失败，请长按文本复制');
    }
    setActionSheetMsg(null);
  };

  // Channel CRUD
  const handleSaveChannel = async (data: {
    id?: string;
    name: string;
    emoji: string;
    description: string;
    color: ChannelColor;
    pinned: boolean;
  }) => {
    const now = Date.now();
    if (data.id) {
      await db.channels.update(data.id, {
        name: data.name,
        emoji: data.emoji,
        description: data.description,
        color: data.color,
        pinned: data.pinned,
      });
      setChannels((prev) =>
        prev.map((c) =>
          c.id === data.id
            ? {
                ...c,
                name: data.name,
                emoji: data.emoji,
                description: data.description,
                color: data.color,
                pinned: data.pinned,
              }
            : c
        )
      );
      showToast('已更新频道');
    } else {
      const newCh: Channel = {
        id: createId(),
        name: data.name,
        emoji: data.emoji,
        description: data.description,
        color: data.color,
        pinned: data.pinned,
        createdAt: now,
        updatedAt: now,
      };
      await db.channels.add(newCh);
      setChannels((prev) => [newCh, ...prev]);
      setActiveChannelId(newCh.id);
      setMobileView('chat');
      showToast(`已创建频道「${newCh.name}」`);
    }
    setChannelModalTarget(null);
  };

  const handleDeleteChannel = async (id: string) => {
    if (channels.length <= 1) {
      showToast('至少保留一个频道');
      return;
    }
    const ok = window.confirm('删除该频道会同时清除其中的记录，建议先导出备份。确定删除吗？');
    if (!ok) return;

    await db.transaction('rw', db.channels, db.messages, async () => {
      await db.messages.where('channelId').equals(id).delete();
      await db.channels.delete(id);
    });

    const nextChannels = channels.filter((c) => c.id !== id);
    setChannels(nextChannels);
    setMessages((prev) => prev.filter((m) => m.channelId !== id));
    if (activeChannelId === id && nextChannels[0]) {
      setActiveChannelId(nextChannels[0].id);
    }
    setChannelModalTarget(null);
    showToast('频道已删除');
  };

  // Export & Import
  const handleExportCurrentMarkdown = async () => {
    if (!activeChannel) return;
    const md = await exportMarkdown(activeChannel.id);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`微记-${activeChannel.name}-${stamp}.md`, md, 'text/markdown;charset=utf-8');
    showToast('已导出当前频道 Markdown');
  };

  const handleExportAllMarkdown = async () => {
    const md = await exportMarkdown();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`微记-全部记录-${stamp}.md`, md, 'text/markdown;charset=utf-8');
    showToast('已导出全部 Markdown');
  };

  const handleExportJSON = async () => {
    const json = await exportBackupJSON();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`微记-完整备份-${stamp}.json`, json, 'application/json;charset=utf-8');
    showToast('已导出完整 JSON 备份');
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const stats = await importBackupJSON(text);
      await reloadAll();
      setShowSettings(false);
      showToast(`已恢复 ${stats.channels} 个频道、${stats.messages} 条记录`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入失败，请检查文件格式');
    }
  };

  const canSend = Boolean(draft.trim() || pendingImages.length > 0);
  const activeColorStyle = activeChannel
    ? CHANNEL_COLOR_STYLES[activeChannel.color]
    : CHANNEL_COLOR_STYLES.emerald;

  return (
    <div
      style={viewportHeight ? { height: `${viewportHeight}px` } : undefined}
      className="w-full h-dvh flex overflow-hidden bg-[#f5f5f7] dark:bg-[#0d0d10] text-[#111827] dark:text-[#f3f4f6]"
    >
      {/* Left Sidebar / Mobile Channel List */}
      <aside
        className={`${
          mobileView === 'list' ? 'flex' : 'hidden'
        } md:flex flex-col w-full md:w-[320px] lg:w-[340px] shrink-0 md:border-r border-black/[0.06] dark:border-white/[0.08] h-full`}
      >
        <ChannelList
          channels={channels}
          messages={messages}
          activeChannelId={activeChannel?.id ?? ''}
          darkMode={darkMode}
          globalQuery={globalQuery}
          onGlobalQueryChange={setGlobalQuery}
          onSelectChannel={handleSelectChannel}
          onNewChannel={() => setChannelModalTarget('new')}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenSettings={() => setShowSettings(true)}
          onJumpGlobalMessage={handleJumpGlobalMessage}
        />
      </aside>

      {/* Main Chat Recording Thread */}
      <main
        className={`${
          mobileView === 'chat' ? 'flex' : 'hidden'
        } md:flex flex-1 flex-col h-full min-w-0 bg-[#f2f3f5] dark:bg-[#0f1014] relative`}
      >
        {/* Top Frosted iOS Navigation Bar */}
        <header className="safe-top ios-glass sticky top-0 z-20 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="h-14 px-2 sm:px-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="md:hidden flex items-center gap-0.5 pl-1 pr-2 h-9 rounded-full text-emerald-600 dark:text-emerald-400 font-medium text-[15px] active:bg-black/5 dark:active:bg-white/10 transition shrink-0"
              >
                <ChevronLeft className="w-5 h-5 -ml-0.5" />
                <span>频道</span>
              </button>

              {activeChannel && (
                <button
                  type="button"
                  onClick={() => setChannelModalTarget(activeChannel)}
                  className="flex items-center gap-2.5 min-w-0 px-2 py-1 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition text-left"
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-[17px] shrink-0 ${activeColorStyle.badge}`}
                  >
                    {activeChannel.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-[15.5px] leading-tight truncate">
                      {activeChannel.name}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                      {channelMessages.length} 条记录
                      {activeTagFilter ? ` · #${activeTagFilter}` : ''}
                    </div>
                  </div>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowAppearance(true)}
                aria-label="自定义气泡颜色与字体大小"
                className="w-9 h-9 rounded-full flex items-center justify-center text-amber-600 dark:text-amber-400 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition"
              >
                <Palette className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setShowChannelSearch((s) => !s)}
                aria-label="筛选与搜索"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition active:scale-95 ${
                  showChannelSearch || hasActiveFilter
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Search className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="iPhone 安装与数据导出"
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition"
              >
                <SlidersHorizontal className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>

          {/* Expandable Channel Filter Bar */}
          {(showChannelSearch || hasActiveFilter) && (
            <div className="px-3 sm:px-4 pb-2.5 space-y-2 border-t border-black/[0.04] dark:border-white/[0.05] pt-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={channelQuery}
                    onChange={(e) => setChannelQuery(e.target.value)}
                    placeholder="在本频道内搜索..."
                    className="w-full h-8 pl-8 pr-3 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] text-[13.5px] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyPinned((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl text-[12px] font-medium flex items-center gap-1 transition ${
                    onlyPinned
                      ? 'bg-amber-500 text-white'
                      : 'bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <Pin className="w-3 h-3" />
                  置顶
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyImages((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl text-[12px] font-medium flex items-center gap-1 transition ${
                    onlyImages
                      ? 'bg-sky-500 text-white'
                      : 'bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  图片
                </button>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={clearChannelFilters}
                    className="h-8 px-2 rounded-xl text-[12px] text-rose-500 font-medium"
                  >
                    重置
                  </button>
                )}
              </div>

              {channelTags.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {channelTags.map(([tag, cnt]) => {
                    const selected = activeTagFilter === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setActiveTagFilter(selected ? null : tag)}
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[12px] font-medium transition ${
                          selected
                            ? 'bg-emerald-500 text-white'
                            : 'bg-white/80 dark:bg-white/[0.08] text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        #{tag} <span className="opacity-60">{cnt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Chat Messages Stream */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-2.5"
        >
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
              <div className="w-16 h-16 rounded-3xl bg-white dark:bg-[#191b22] shadow-sm flex items-center justify-center text-3xl mb-3">
                {activeChannel?.emoji ?? '💬'}
              </div>
              <h3 className="font-semibold text-[16px]">
                {hasActiveFilter ? '没有符合筛选条件的记录' : `在「${activeChannel?.name ?? '随手记'}」记下第一条`}
              </h3>
              <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-1 max-w-xs">
                {hasActiveFilter
                  ? '试试切换其他关键词或重置筛选条件'
                  : '支持 #标签 自动归类、发图、以及 - [ ] 可勾选待办清单'}
              </p>
              {!hasActiveFilter && (
                <div className="flex flex-wrap justify-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => insertSnippet('今天突然想到一个点子： #灵感')}
                    className="px-3 py-1.5 rounded-full text-[12.5px] bg-white dark:bg-[#1c1e26] border border-black/[0.06] dark:border-white/[0.08] shadow-xs active:scale-95 transition"
                  >
                    💡 记一条灵感
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('- [ ] ')}
                    className="px-3 py-1.5 rounded-full text-[12.5px] bg-white dark:bg-[#1c1e26] border border-black/[0.06] dark:border-white/[0.08] shadow-xs active:scale-95 transition"
                  >
                    ✅ 写一条待办
                  </button>
                </div>
              )}
            </div>
          ) : (
            filteredMessages.map((msg, idx) => {
              const dateLabel = formatDateGroup(msg.createdAt);
              const prevDateLabel =
                idx > 0 ? formatDateGroup(filteredMessages[idx - 1].createdAt) : null;
              const showDateDivider = dateLabel !== prevDateLabel;
              const replyMsg = msg.replyToId ? messageMap.get(msg.replyToId) : undefined;

              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider && (
                    <div className="flex justify-center py-1.5 select-none">
                      <span className="px-3 py-0.5 rounded-full text-[11.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] text-gray-500 dark:text-gray-400">
                        {dateLabel}
                      </span>
                    </div>
                  )}

                  <MessageBubble
                    message={msg}
                    replyMessage={replyMsg}
                    channelColor={activeChannel?.color ?? 'emerald'}
                    appearance={appearance}
                    isSelected={actionSheetMsg?.id === msg.id}
                    isHighlighted={highlightedMsgId === msg.id}
                    onOpenActions={handleOpenMessageActions}
                    onTagClick={(tag) => {
                      setActiveTagFilter(tag);
                      setShowChannelSearch(true);
                    }}
                    onJumpToMessage={handleJumpToMessage}
                    onToggleTodoLine={handleToggleTodoLine}
                    onPreviewImage={setPreviewImageSrc}
                  />
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Bottom Sticky Composer */}
        <footer className="safe-bottom ios-glass border-t border-black/[0.06] dark:border-white/[0.08] px-3 sm:px-4 pt-2">
          {/* Reply or Edit Context Banner */}
          {(replyTarget || editingMessage) && (
            <div className="mb-2 px-3 py-1.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-between gap-2 text-[12.5px]">
              <div className="flex items-center gap-2 min-w-0">
                {editingMessage ? (
                  <Pencil className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <CornerUpLeft className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
                <span className="truncate opacity-80">
                  {editingMessage
                    ? `正在编辑：${editingMessage.content || '[图片消息]'}`
                    : `引用：${replyTarget?.content || '[图片消息]'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplyTarget(null);
                  if (editingMessage) {
                    setEditingMessage(null);
                    setDraft('');
                    setPendingImages([]);
                  }
                }}
                className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Pending Image Previews */}
          {pendingImages.length > 0 && (
            <div className="mb-2 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {pendingImages.map((img) => (
                <div key={img.id} className="relative shrink-0">
                  <img
                    src={img.dataUrl}
                    alt="待发送图片"
                    className="w-16 h-16 rounded-xl object-cover border border-black/10 dark:border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingImages((prev) => prev.filter((p) => p.id !== img.id))
                    }
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Quick Helpers Row */}
          <div className="flex items-center gap-1.5 mb-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-7 px-2.5 rounded-full text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300 flex items-center gap-1 active:scale-95 transition"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              图片
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('#')}
              className="h-7 px-2.5 rounded-full text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300 flex items-center gap-1 active:scale-95 transition"
            >
              <Hash className="w-3.5 h-3.5" />
              标签
            </button>
            <button
              type="button"
              onClick={() =>
                insertSnippet(draft && !draft.endsWith('\n') ? '\n- [ ] ' : '- [ ] ')
              }
              className="h-7 px-2.5 rounded-full text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300 flex items-center gap-1 active:scale-95 transition"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              待办
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {/* Input Pill + Send Button */}
          <div className="flex items-end gap-2">
            <div className="flex-1 bg-white dark:bg-[#1b1d24] rounded-[22px] border border-black/[0.08] dark:border-white/[0.1] px-3.5 py-2 shadow-xs focus-within:ring-2 focus-within:ring-emerald-500/35 transition">
              <textarea
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={`记一条到「${activeChannel?.name ?? '随手记'}」...`}
                className="w-full bg-transparent resize-none leading-[1.45] max-h-[136px] focus:outline-none placeholder:text-gray-400"
              />
            </div>

            <button
              type="button"
              disabled={!canSend}
              onClick={handleSend}
              aria-label={editingMessage ? '保存修改' : '发送'}
              className={`w-10 h-10 mb-0.5 rounded-full flex items-center justify-center shrink-0 transition active:scale-90 ${
                canSend
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25 hover:bg-emerald-600'
                  : 'bg-black/[0.08] dark:bg-white/[0.08] text-gray-400 cursor-not-allowed'
              }`}
            >
              {editingMessage ? (
                <Check className="w-5 h-5 stroke-[2.5]" />
              ) : (
                <ArrowUp className="w-5 h-5 stroke-[2.5]" />
              )}
            </button>
          </div>
        </footer>
      </main>

      {/* Channel Create / Edit Modal */}
      {channelModalTarget && (
        <ChannelModal
          channel={channelModalTarget === 'new' ? null : channelModalTarget}
          canDelete={channels.length > 1}
          onClose={() => setChannelModalTarget(null)}
          onSave={handleSaveChannel}
          onDelete={handleDeleteChannel}
        />
      )}

      {/* Appearance (Bubble Color & Font Size) Modal */}
      {showAppearance && (
        <AppearanceModal
          appearance={appearance}
          onChange={setAppearance}
          onClose={() => setShowAppearance(false)}
        />
      )}

      {/* Settings / Backup / iPhone PWA Guide Modal */}
      {showSettings && (
        <SettingsModal
          channelCount={channels.length}
          messageCount={messages.length}
          activeChannelName={activeChannel?.name}
          onClose={() => setShowSettings(false)}
          onExportCurrentMarkdown={handleExportCurrentMarkdown}
          onExportAllMarkdown={handleExportAllMarkdown}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
        />
      )}

      {/* Image Lightbox */}
      {previewImageSrc && (
        <div
          onClick={() => setPreviewImageSrc(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setPreviewImageSrc(null)}
            className="absolute top-4 right-4 safe-top w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImageSrc}
            alt="放大预览"
            className="max-w-full max-h-[88dvh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* iOS-Style Message Action Sheet */}
      {actionSheetMsg && (
        <div
          onClick={() => setActionSheetMsg(null)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-2 safe-bottom"
          >
            <div className="rounded-[22px] bg-white/95 dark:bg-[#1c1d24]/95 backdrop-blur-xl overflow-hidden shadow-2xl border border-black/[0.06] dark:border-white/[0.08]">
              {/* Message snippet preview */}
              <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] text-[12.5px] text-gray-500 dark:text-gray-400 line-clamp-2 break-words">
                {actionSheetMsg.content || `[包含 ${actionSheetMsg.attachments.length} 张图片]`}
              </div>

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                <button
                  type="button"
                  onClick={() => handleStartReply(actionSheetMsg)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-[15.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:bg-black/[0.08] transition"
                >
                  <CornerUpLeft className="w-[18px] h-[18px] text-emerald-500" />
                  <span>引用回复</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStartEdit(actionSheetMsg)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-[15.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:bg-black/[0.08] transition"
                >
                  <Pencil className="w-[18px] h-[18px] text-sky-500" />
                  <span>编辑内容</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTogglePin(actionSheetMsg)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-[15.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:bg-black/[0.08] transition"
                >
                  <Pin
                    className={`w-[18px] h-[18px] text-amber-500 ${
                      actionSheetMsg.pinned ? 'fill-current' : ''
                    }`}
                  />
                  <span>{actionSheetMsg.pinned ? '取消置顶' : '置顶这条记录'}</span>
                </button>

                {actionSheetMsg.content && (
                  <button
                    type="button"
                    onClick={() => handleCopyMessage(actionSheetMsg)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 text-[15.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:bg-black/[0.08] transition"
                  >
                    <Copy className="w-[18px] h-[18px] text-gray-500 dark:text-gray-400" />
                    <span>复制文字</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteMessage(actionSheetMsg)}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-[15.5px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 active:bg-rose-500/15 transition"
                >
                  <Trash2 className="w-[18px] h-[18px]" />
                  <span>删除这条记录</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActionSheetMsg(null)}
              className="w-full py-3.5 rounded-[20px] bg-white/95 dark:bg-[#1c1d24]/95 text-[15.5px] font-semibold text-gray-700 dark:text-gray-200 shadow-lg active:scale-[0.99] transition"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification with Optional Undo */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-gray-900/92 dark:bg-white/95 text-white dark:text-gray-900 text-[13px] font-medium shadow-lg flex items-center gap-3">
          <span>{toast.text}</span>
          {toast.undoMsg && (
            <button
              type="button"
              onClick={() => handleUndoDelete(toast.undoMsg!)}
              className="text-emerald-400 dark:text-emerald-600 font-bold underline underline-offset-2 active:opacity-75"
            >
              撤销
            </button>
          )}
        </div>
      )}
    </div>
  );
}
