import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { ToolId } from '../../types/batch';

interface NavbarProps {
  activeTool: ToolId;
  onBackHome: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Navbar({
  activeTool,
  onBackHome,
  isDark,
  onToggleTheme,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {activeTool !== 'hub' && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Kembali ke beranda"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Kembali</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2.5 text-left"
          >
            <img
              src="/app-icon.png"
              alt="LocalBatch"
              className="h-8 w-8 rounded-lg object-cover shadow-xs"
            />
            <div>
              <span className="block text-sm font-semibold leading-none sm:text-base">
                LocalBatch
              </span>
              <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                Batch Utility Tool
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>100% Lokal</span>
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
