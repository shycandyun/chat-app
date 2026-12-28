import React from 'react';
import { Check, CornerUpLeft, MoreHorizontal, Pin } from 'lucide-react';
import type { AppearanceSettings, ChannelColor, Message } from '../types';
import { CHANNEL_COLOR_STYLES, formatTime, isDarkColor } from '../utils';

interface MessageBubbleProps {
  message: Message;
  replyMessage?: Message;
  channelColor: ChannelColor;
  appearance: AppearanceSettings;
  isSelected: boolean;
  isHighlighted: boolean;
  onOpenActions: (msg: Message) => void;
  onTagClick: (tag: string) => void;
  onJumpToMessage: (id: string) => void;
  onToggleTodoLine: (msg: Message, lineIndex: number) => void;
  onPreviewImage: (src: string) => void;
}

const TODO_REGEX = /^(\s*-\s*\[)([ xX])(\]\s*)(.*)$/;

function renderInlineText(
  text: string,
  onTagClick: (tag: string) => void,
  isDarkBubble: boolean
) {
  const tokenRegex = /(https?:\/\/[^\s]+|(?:^|\s)#[\p{L}\p{N}_\-/]+)/gu;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    const start = match.index;
    const raw = match[0];

    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      parts.push(
        <a
          key={`${start}-url`}
          href={raw}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`underline underline-offset-2 break-all ${
            isDarkBubble
              ? 'text-amber-300 decoration-amber-300/60'
              : 'text-amber-900 decoration-amber-700/50'
          }`}
        >
          {raw}
        </a>
      );
    } else {
      const leadingSpace = raw.startsWith(' ') ? raw[0] : '';
      const tagFull = raw.trim();
      const tagName = tagFull.slice(1);
      if (leadingSpace) parts.push(leadingSpace);
      parts.push(
        <button
          key={`${start}-tag`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTagClick(tagName);
          }}
          style={{ fontSize: '0.84em' }}
          className={`inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md font-medium active:scale-95 transition ${
            isDarkBubble
              ? 'bg-white/[0.14] text-amber-200 hover:bg-white/[0.22]'
              : 'bg-black/[0.07] text-amber-950 hover:bg-black/[0.12]'
          }`}
        >
          {tagFull}
        </button>
      );
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  replyMessage,
  channelColor,
  appearance,
  isSelected,
  isHighlighted,
  onOpenActions,
  onTagClick,
  onJumpToMessage,
  onToggleTodoLine,
  onPreviewImage,
}) => {
  const style = CHANNEL_COLOR_STYLES[channelColor];
  const lines = message.content.split('\n');
  const isEdited = message.updatedAt - message.createdAt > 1500;
  const isCustomColor = appearance.bubbleColorMode === 'custom';
  const customIsDark = isCustomColor ? isDarkColor(appearance.bubbleColor) : false;

  return (
    <div
      id={`msg-${message.id}`}
      className="flex flex-col items-end group"
    >
      <div className="max-w-[88%] sm:max-w-[78%] flex flex-col items-end">
        <div
          onClick={(e) => {
            e.stopPropagation();
            const selection = window.getSelection?.()?.toString();
            if (selection) return;
            onOpenActions(message);
          }}
          style={
            isCustomColor
              ? {
                  backgroundColor: appearance.bubbleColor,
                  color: customIsDark ? '#f9fafb' : '#111827',
                }
              : undefined
          }
          className={`relative rounded-[20px] rounded-br-[6px] px-3.5 py-2.5 border shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-pointer transition-all select-text ${
            isCustomColor
              ? customIsDark
                ? 'border-white/15'
                : 'border-black/10'
              : `${style.bubble} ${style.bubbleText}`
          } ${isHighlighted ? 'bubble-flash' : ''} ${
            isSelected ? 'ring-2 ring-emerald-500/60' : ''
          }`}
        >
          {/* Pin badge */}
          {message.pinned && (
            <div className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 mb-1.5 bg-amber-500/12 px-2 py-0.5 rounded-full">
              <Pin className="w-3 h-3 fill-current" />
              已置顶
            </div>
          )}

          {/* Quoted Reply */}
          {replyMessage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpToMessage(replyMessage.id);
              }}
              className="w-full text-left mb-2 pl-2.5 pr-2 py-1.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border-l-[3px] border-emerald-500 hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition"
            >
              <div className="text-[11px] font-medium opacity-65 flex items-center gap-1">
                <CornerUpLeft className="w-3 h-3" />
                引用 · {formatTime(replyMessage.createdAt)}
              </div>
              <div className="text-[12.5px] opacity-80 line-clamp-2 break-words mt-0.5">
                {replyMessage.content || `[${replyMessage.attachments.length} 张图片]`}
              </div>
            </button>
          )}

          {/* Content with Todo & Tag support */}
          {message.content && (
            <div
              style={{ fontSize: `${appearance.fontSize}px` }}
              className="leading-[1.55] break-words whitespace-pre-wrap space-y-1"
            >
              {lines.map((line, idx) => {
                const todoMatch = line.match(TODO_REGEX);
                if (todoMatch) {
                  const checked = todoMatch[2].toLowerCase() === 'x';
                  const body = todoMatch[4];
                  return (
                    <div key={idx} className="flex items-start gap-2 py-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleTodoLine(message, idx);
                        }}
                        aria-label={checked ? '取消完成' : '标记完成'}
                        className={`mt-[0.22em] w-[1.08em] h-[1.08em] rounded-full border flex items-center justify-center shrink-0 transition active:scale-90 ${
                          checked
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : customIsDark
                              ? 'border-white/50 bg-white/10'
                              : 'border-gray-600/50 bg-white/60'
                        }`}
                      >
                        {checked && <Check className="w-[0.7em] h-[0.7em] stroke-[3]" />}
                      </button>
                      <span
                        className={`flex-1 ${
                          checked ? 'line-through opacity-55' : ''
                        }`}
                      >
                        {renderInlineText(body, onTagClick, customIsDark)}
                      </span>
                    </div>
                  );
                }

                if (line === '') {
                  return <div key={idx} className="h-1.5" />;
                }

                return (
                  <div key={idx}>
                    {renderInlineText(line, onTagClick, customIsDark)}
                  </div>
                );
              })}
            </div>
          )}

          {/* Image Attachments */}
          {message.attachments.length > 0 && (
            <div
              className={`grid gap-1.5 ${message.content ? 'mt-2' : ''} ${
                message.attachments.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-2'
              }`}
            >
              {message.attachments.map((att) => (
                <button
                  key={att.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewImage(att.dataUrl);
                  }}
                  className="overflow-hidden rounded-xl bg-black/5 dark:bg-white/5 focus:outline-none active:opacity-85 transition"
                >
                  <img
                    src={att.dataUrl}
                    alt="图片记录"
                    loading="lazy"
                    className={`w-full object-cover ${
                      message.attachments.length === 1
                        ? 'max-h-72 rounded-xl'
                        : 'h-32 sm:h-36 rounded-xl'
                    }`}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Meta Footer */}
          <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] opacity-55 select-none">
            {isEdited && <span>已编辑</span>}
            <span>{formatTime(message.createdAt)}</span>
            <button
              type="button"
              aria-label="消息操作菜单"
              onClick={(e) => {
                e.stopPropagation();
                onOpenActions(message);
              }}
              className="p-0.5 -mr-1 rounded-full hover:bg-black/10 dark:hover:bg-white/15 active:scale-90 transition"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
