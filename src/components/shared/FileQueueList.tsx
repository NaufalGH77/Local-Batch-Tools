import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatBytes } from '../../lib/format';
import { downloadBlob } from '../../lib/zip/downloadHelpers';
import type { BatchFileItem } from '../../types/batch';

interface FileQueueListProps {
  items: BatchFileItem[];
  allowReorder?: boolean;
  onRemove: (id: string) => void;
  onMove?: (index: number, direction: -1 | 1) => void;
  onClearAll: () => void;
}

export function FileQueueList({
  items,
  allowReorder = false,
  onRemove,
  onMove,
  onClearAll,
}: FileQueueListProps) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <span className="text-sm font-semibold">
          Antrean File ({items.length})
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
        >
          Hapus semua
        </button>
      </div>

      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {items.map((item, idx) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {item.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatBytes(item.size)}
                  {item.outputSize !== undefined && (
                    <span className="ml-1.5 text-emerald-600 dark:text-emerald-400">
                      → {formatBytes(item.outputSize)}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <StatusBadge status={item.status} />

              {item.status === 'done' && item.outputBlob && (
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(item.outputBlob!, item.outputName ?? item.name)
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                  aria-label={`Unduh ${item.outputName ?? item.name}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Unduh</span>
                </button>
              )}

              {allowReorder && onMove && (
                <>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMove(idx, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    aria-label="Geser ke atas"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => onMove(idx, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    aria-label="Geser ke bawah"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                aria-label={`Hapus ${item.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusBadge({ status }: { status: BatchFileItem['status'] }) {
  switch (status) {
    case 'waiting':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Clock className="h-3 w-3" />
          <span className="hidden sm:inline">Menunggu</span>
        </span>
      );
    case 'processing':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span className="hidden sm:inline">Proses</span>
        </span>
      );
    case 'done':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          <span className="hidden sm:inline">Selesai</span>
        </span>
      );
    case 'error':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          <XCircle className="h-3 w-3" />
          <span className="hidden sm:inline">Gagal</span>
        </span>
      );
  }
}
