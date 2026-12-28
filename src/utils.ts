import type { AppearanceSettings, ChannelColor, MessageAttachment } from './types';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function extractTags(text: string): string[] {
  const matches = text.match(/(?:^|\s)#([\p{L}\p{N}_\-/]+)/gu);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const m of matches) {
    const tag = m.trim().slice(1);
    if (tag) unique.add(tag);
  }
  return Array.from(unique);
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateGroup(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);

  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '昨天';
  if (diffDays === 2) return '前天';
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatListTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);

  if (diffDays === 0) return formatTime(ts);
  if (diffDays === 1) return '昨天';
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

export async function compressImageFile(file: File, maxDimension = 1280, quality = 0.8): Promise<MessageAttachment> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('无法读取图片'));
      el.src = bitmapUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持图片压缩');
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return {
      id: createId(),
      type: 'image',
      dataUrl,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const CHANNEL_COLOR_STYLES: Record<
  ChannelColor,
  { badge: string; bubble: string; bubbleText: string; dot: string; ring: string }
> = {
  emerald: {
    badge: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    bubble: 'bg-[#dcfce7] dark:bg-[#144332] border-emerald-500/15',
    bubbleText: 'text-gray-900 dark:text-emerald-50',
    dot: 'bg-emerald-500',
    ring: 'ring-emerald-500/30',
  },
  sky: {
    badge: 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    bubble: 'bg-[#e0f2fe] dark:bg-[#13344c] border-sky-500/15',
    bubbleText: 'text-gray-900 dark:text-sky-50',
    dot: 'bg-sky-500',
    ring: 'ring-sky-500/30',
  },
  amber: {
    badge: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    bubble: 'bg-[#fef3c7] dark:bg-[#433012] border-amber-500/15',
    bubbleText: 'text-gray-900 dark:text-amber-50',
    dot: 'bg-amber-500',
    ring: 'ring-amber-500/30',
  },
  violet: {
    badge: 'bg-violet-500/12 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
    bubble: 'bg-[#ede9fe] dark:bg-[#2c1f4a] border-violet-500/15',
    bubbleText: 'text-gray-900 dark:text-violet-50',
    dot: 'bg-violet-500',
    ring: 'ring-violet-500/30',
  },
  rose: {
    badge: 'bg-rose-500/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    bubble: 'bg-[#ffe4e6] dark:bg-[#471c26] border-rose-500/15',
    bubbleText: 'text-gray-900 dark:text-rose-50',
    dot: 'bg-rose-500',
    ring: 'ring-rose-500/30',
  },
  slate: {
    badge: 'bg-slate-500/12 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
    bubble: 'bg-white dark:bg-[#202229] border-black/8 dark:border-white/10',
    bubbleText: 'text-gray-900 dark:text-gray-100',
    dot: 'bg-slate-500',
    ring: 'ring-slate-500/30',
  },
};

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

const APPEARANCE_STORAGE_KEY = 'chatnote_appearance_v1';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  bubbleColorMode: 'custom',
  bubbleColor: '#fef08a',
  fontSize: 17,
};

export function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      bubbleColorMode: parsed.bubbleColorMode === 'channel' ? 'channel' : 'custom',
      bubbleColor:
        typeof parsed.bubbleColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.bubbleColor)
          ? parsed.bubbleColor
          : DEFAULT_APPEARANCE.bubbleColor,
      fontSize:
        typeof parsed.fontSize === 'number' && parsed.fontSize >= 13 && parsed.fontSize <= 28
          ? Math.round(parsed.fontSize)
          : DEFAULT_APPEARANCE.fontSize,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function isDarkColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}
