import React from 'react';
import { Check, Minus, Palette, Plus, RotateCcw, Sparkles, X } from 'lucide-react';
import type { AppearanceSettings } from '../types';
import { DEFAULT_APPEARANCE, isDarkColor } from '../utils';

interface AppearanceModalProps {
  appearance: AppearanceSettings;
  onChange: (next: AppearanceSettings) => void;
  onClose: () => void;
}

const COLOR_PRESETS = [
  { name: '暖黄', hex: '#fef08a' },
  { name: '奶油黄', hex: '#fef3c7' },
  { name: '柠檬黄', hex: '#fde047' },
  { name: '杏橘', hex: '#fed7aa' },
  { name: '微信绿', hex: '#dcfce7' },
  { name: '晴空蓝', hex: '#e0f2fe' },
  { name: '薰衣草', hex: '#ede9fe' },
  { name: '樱花粉', hex: '#ffe4e6' },
  { name: '极简白', hex: '#ffffff' },
  { name: '深炭灰', hex: '#27272a' },
];

const FONT_PRESETS = [
  { label: '小', size: 15 },
  { label: '标准', size: 17 },
  { label: '大', size: 19 },
  { label: '特大', size: 22 },
  { label: '超大', size: 25 },
];

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  appearance,
  onChange,
  onClose,
}) => {
  const previewBg =
    appearance.bubbleColorMode === 'custom' ? appearance.bubbleColor : '#fef08a';
  const darkText = !isDarkColor(previewBg);

  const setFontSize = (size: number) => {
    const clamped = Math.max(13, Math.min(28, Math.round(size)));
    onChange({ ...appearance, fontSize: clamped });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#17181d] rounded-t-[28px] sm:rounded-[28px] p-5 safe-bottom shadow-2xl border border-black/[0.06] dark:border-white/[0.08] space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-500" />
            <h2 className="text-[17px] font-bold">气泡颜色与字体大小</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_APPEARANCE)}
              title="恢复默认"
              className="h-8 px-2.5 rounded-full text-[12px] font-medium bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300 flex items-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              默认
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-black/[0.05] dark:bg-white/[0.08]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="rounded-2xl p-4 bg-[#f2f3f5] dark:bg-[#0f1014] border border-black/[0.05] dark:border-white/[0.06] flex justify-end">
          <div
            style={{
              backgroundColor:
                appearance.bubbleColorMode === 'custom'
                  ? appearance.bubbleColor
                  : undefined,
              color:
                appearance.bubbleColorMode === 'custom'
                  ? darkText
                    ? '#111827'
                    : '#f9fafb'
                  : undefined,
              fontSize: `${appearance.fontSize}px`,
            }}
            className={`max-w-[92%] rounded-[20px] rounded-br-[6px] px-3.5 py-2.5 border shadow-xs leading-[1.55] transition-all ${
              appearance.bubbleColorMode === 'channel'
                ? 'bg-[#dcfce7] dark:bg-[#144332] text-gray-900 dark:text-emerald-50 border-emerald-500/15'
                : 'border-black/10'
            }`}
          >
            <div>
              实时预览效果：今天心情不错{' '}
              <span
                style={{ fontSize: '0.85em' }}
                className={`inline-block px-1.5 py-0.5 rounded-md font-medium ${
                  appearance.bubbleColorMode === 'custom' && !darkText
                    ? 'bg-white/15 text-amber-200'
                    : 'bg-black/[0.07] text-amber-900'
                }`}
              >
                #随手记
              </span>
            </div>
            <div className="mt-1 text-right text-[11px] opacity-55">
              21:15 · {appearance.fontSize}px
            </div>
          </div>
        </div>

        {/* Bubble Color Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-gray-600 dark:text-gray-300">
              消息气泡背景色
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...appearance,
                  bubbleColorMode:
                    appearance.bubbleColorMode === 'channel' ? 'custom' : 'channel',
                })
              }
              className={`px-2.5 py-1 rounded-full text-[12px] font-medium flex items-center gap-1 transition ${
                appearance.bubbleColorMode === 'channel'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-black/[0.05] dark:bg-white/[0.08] text-gray-600 dark:text-gray-300'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              随频道配色
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            {COLOR_PRESETS.map((preset) => {
              const selected =
                appearance.bubbleColorMode === 'custom' &&
                appearance.bubbleColor.toLowerCase() === preset.hex.toLowerCase();
              const presetIsDark = isDarkColor(preset.hex);
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...appearance,
                      bubbleColorMode: 'custom',
                      bubbleColor: preset.hex,
                    })
                  }
                  className="flex flex-col items-center gap-1 group active:scale-95 transition"
                >
                  <span
                    style={{ backgroundColor: preset.hex }}
                    className={`w-10 h-10 rounded-2xl border flex items-center justify-center shadow-xs transition ${
                      selected
                        ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-[#17181d] border-black/15'
                        : 'border-black/15 dark:border-white/15'
                    }`}
                  >
                    {selected && (
                      <Check
                        className={`w-4 h-4 stroke-[3] ${
                          presetIsDark ? 'text-white' : 'text-gray-900'
                        }`}
                      />
                    )}
                  </span>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom Free Color Picker */}
          <label className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] cursor-pointer">
            <div className="flex items-center gap-2.5">
              <span
                style={{ backgroundColor: appearance.bubbleColor }}
                className="w-6 h-6 rounded-full border border-black/15 shadow-xs"
              />
              <div>
                <div className="text-[13.5px] font-medium">自定义任意颜色</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 uppercase">
                  {appearance.bubbleColorMode === 'channel'
                    ? '当前：跟随频道自动配色'
                    : appearance.bubbleColor}
                </div>
              </div>
            </div>
            <input
              type="color"
              value={appearance.bubbleColor}
              onChange={(e) =>
                onChange({
                  ...appearance,
                  bubbleColorMode: 'custom',
                  bubbleColor: e.target.value,
                })
              }
              className="w-9 h-8 rounded-lg cursor-pointer bg-transparent border-0"
            />
          </label>
        </section>

        {/* Font Size Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-gray-600 dark:text-gray-300">
              消息字体大小
            </span>
            <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {appearance.fontSize} px
            </span>
          </div>

          {/* Preset pills */}
          <div className="grid grid-cols-5 gap-1.5">
            {FONT_PRESETS.map((p) => {
              const active = appearance.fontSize === p.size;
              return (
                <button
                  key={p.size}
                  type="button"
                  onClick={() => setFontSize(p.size)}
                  className={`py-2 rounded-xl text-[12.5px] font-medium transition active:scale-95 ${
                    active
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-black/[0.04] dark:bg-white/[0.07] text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Fine Slider + Step Buttons */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => setFontSize(appearance.fontSize - 1)}
              aria-label="减小字号"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#23252f] flex items-center justify-center shadow-xs active:scale-90 transition"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={13}
              max={28}
              step={1}
              value={appearance.fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="flex-1 accent-emerald-500 h-2 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setFontSize(appearance.fontSize + 1)}
              aria-label="增大字号"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#23252f] flex items-center justify-center shadow-xs active:scale-90 transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </section>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-[15px] shadow-sm active:scale-[0.98] transition"
        >
          完成
        </button>
      </div>
    </div>
  );
};
