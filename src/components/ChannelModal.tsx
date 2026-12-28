import React, { useState } from 'react';
import { Pin, Trash2, X } from 'lucide-react';
import type { Channel, ChannelColor } from '../types';
import { CHANNEL_COLOR_STYLES } from '../utils';

interface ChannelModalProps {
  channel?: Channel | null;
  canDelete: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    emoji: string;
    description: string;
    color: ChannelColor;
    pinned: boolean;
  }) => void;
  onDelete?: (id: string) => void;
}

const EMOJI_PRESETS = ['💬', '💡', '✅', '🌙', '📚', '💼', '🎯', '✈️', '🍽️', '💰', '🎧', '🧠', '📸', '🏃'];
const COLORS: ChannelColor[] = ['emerald', 'sky', 'amber', 'violet', 'rose', 'slate'];

export const ChannelModal: React.FC<ChannelModalProps> = ({
  channel,
  canDelete,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState(channel?.name ?? '');
  const [emoji, setEmoji] = useState(channel?.emoji ?? '💬');
  const [description, setDescription] = useState(channel?.description ?? '');
  const [color, setColor] = useState<ChannelColor>(channel?.color ?? 'emerald');
  const [pinned, setPinned] = useState(channel?.pinned ?? false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: channel?.id,
      name: name.trim(),
      emoji: emoji.trim() || '💬',
      description: description.trim(),
      color,
      pinned,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-[#17181d] rounded-t-[28px] sm:rounded-[28px] p-5 safe-bottom shadow-2xl border border-black/[0.06] dark:border-white/[0.08]"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[17px] font-bold">{channel ? '编辑频道' : '新建频道'}</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-black/[0.05] dark:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              频道名称
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：读书摘录、工作日报、买菜清单"
              className="w-full h-11 px-3.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              图标 Emoji
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition active:scale-90 ${
                    emoji === em
                      ? 'bg-emerald-500/20 ring-2 ring-emerald-500'
                      : 'bg-black/[0.04] dark:bg-white/[0.06]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              气泡主题色
            </label>
            <div className="flex items-center gap-2.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c}
                  className={`w-8 h-8 rounded-full ${CHANNEL_COLOR_STYLES[c].dot} transition active:scale-90 ${
                    color === c ? 'ring-4 ring-offset-2 dark:ring-offset-[#17181d] ' + CHANNEL_COLOR_STYLES[c].ring : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-gray-500 dark:text-gray-400 mb-1.5">
              简介（可选）
            </label>
            <input
              type="text"
              maxLength={60}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="用来记什么？"
              className="w-full h-10 px-3.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.07] text-[14px] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <button
            type="button"
            onClick={() => setPinned((p) => !p)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-between text-[14px]"
          >
            <span className="flex items-center gap-2 font-medium">
              <Pin className={`w-4 h-4 ${pinned ? 'text-amber-500 fill-current' : 'text-gray-400'}`} />
              置顶在聊天列表顶部
            </span>
            <span
              className={`w-10 h-6 rounded-full p-0.5 transition ${
                pinned ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  pinned ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <div className="flex items-center gap-2 pt-1">
            {channel && canDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(channel.id)}
                className="h-11 px-4 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium text-[14px] flex items-center gap-1.5 active:scale-95 transition"
              >
                <Trash2 className="w-4 h-4" />
                删除
              </button>
            )}
            <button
              type="submit"
              className="flex-1 h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-[15px] shadow-sm active:scale-[0.98] transition"
            >
              {channel ? '保存修改' : '创建频道'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
