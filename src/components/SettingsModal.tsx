import React, { useRef } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Share,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { isIOSDevice, isStandaloneMode } from '../utils';

interface SettingsModalProps {
  channelCount: number;
  messageCount: number;
  activeChannelName?: string;
  onClose: () => void;
  onExportCurrentMarkdown: () => void;
  onExportAllMarkdown: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  channelCount,
  messageCount,
  activeChannelName,
  onClose,
  onExportCurrentMarkdown,
  onExportAllMarkdown,
  onExportJSON,
  onImportJSON,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const ios = isIOSDevice();
  const standalone = isStandaloneMode();

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto bg-white dark:bg-[#17181d] rounded-t-[28px] sm:rounded-[28px] p-5 safe-bottom shadow-2xl border border-black/[0.06] dark:border-white/[0.08] space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold">iPhone 安装与数据管理</h2>
            <p className="text-[12px] text-gray-500 dark:text-gray-400 mt-0.5">
              本地已存储 {channelCount} 个频道 · {messageCount} 条记录
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-black/[0.05] dark:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* iPhone PWA Guide */}
        <section className="rounded-2xl p-4 bg-emerald-500/[0.08] border border-emerald-500/20 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-[14.5px] text-emerald-800 dark:text-emerald-300">
              <Smartphone className="w-4 h-4" />
              如何像原生 App 一样装到 iPhone
            </div>
            {standalone && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                <CheckCircle2 className="w-3 h-3" />
                已独立运行
              </span>
            )}
          </div>

          <ol className="text-[13px] leading-relaxed text-gray-700 dark:text-gray-300 space-y-1.5 list-decimal list-inside">
            <li>
              用 iPhone 自带的 <strong>Safari 浏览器</strong> 打开本页面（不要用微信内置浏览器）。
            </li>
            <li>
              点击底部工具栏中间的 <Share className="w-3.5 h-3.5 inline mx-0.5 -mt-0.5" /> <strong>分享</strong> 按钮。
            </li>
            <li>
              向上滑动菜单，选择 <strong>「添加到主屏幕」</strong> 并点右上角「添加」。
            </li>
            <li>
              回到桌面点击绿色 <strong>「微记」</strong> 图标，即可以全屏无地址栏模式离线使用。
            </li>
          </ol>

          {!ios && (
            <p className="text-[11.5px] text-emerald-700/80 dark:text-emerald-300/80 pt-1">
              提示：局域网开发时可在 iPhone Safari 访问终端显示的 Network 地址体验；部署到 Vercel / Cloudflare Pages（HTTPS）后即可开启完整离线缓存。
            </p>
          )}
        </section>

        {/* Export & Backup */}
        <section className="space-y-2.5">
          <h3 className="text-[13px] font-semibold text-gray-500 dark:text-gray-400">
            数据导出与恢复（数据 100% 归你所有）
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeChannelName && (
              <button
                type="button"
                onClick={onExportCurrentMarkdown}
                className="flex items-center gap-2.5 p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-left active:scale-[0.98] transition"
              >
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold truncate">导出当前频道 MD</div>
                  <div className="text-[11.5px] text-gray-500 truncate">{activeChannelName}</div>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={onExportAllMarkdown}
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-left active:scale-[0.98] transition"
            >
              <Download className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <div className="text-[13.5px] font-semibold">导出全部 Markdown</div>
                <div className="text-[11.5px] text-gray-500">适合导入 Obsidian / Notion</div>
              </div>
            </button>

            <button
              type="button"
              onClick={onExportJSON}
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-left active:scale-[0.98] transition"
            >
              <FileJson className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <div className="text-[13.5px] font-semibold">完整 JSON 备份</div>
                <div className="text-[11.5px] text-gray-500">含频道、图片与引用关系</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2.5 p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] text-left active:scale-[0.98] transition"
            >
              <Upload className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0" />
              <div>
                <div className="text-[13.5px] font-semibold">导入 JSON 恢复</div>
                <div className="text-[11.5px] text-gray-500">合并恢复历史备份文件</div>
              </div>
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJSON(file);
                e.target.value = '';
              }
            }}
          />
        </section>
      </div>
    </div>
  );
};
