import { useState } from 'react';
import {
  FileImage,
  FilePlus2,
  FileSpreadsheet,
  Files,
  ImageDown,
  Scissors,
  TextCursorInput,
} from 'lucide-react';
import { TOOLS } from '../../data/tools';
import type { ToolDefinition, ToolId } from '../../types/batch';

interface ToolHubProps {
  onSelectTool: (id: Exclude<ToolId, 'hub'>) => void;
}

const TOOL_ICONS: Record<ToolDefinition['id'], typeof ImageDown> = {
  'image-compress': ImageDown,
  'image-convert': FileImage,
  'pdf-merge': Files,
  'pdf-split': Scissors,
  'images-to-pdf': FilePlus2,
  'pdf-to-images': FileSpreadsheet,
  'batch-rename': TextCursorInput,
};

export function ToolHub({ onSelectTool }: ToolHubProps) {
  const [filter, setFilter] = useState<'all' | 'image' | 'pdf'>('all');

  const visibleTools = TOOLS.filter((tool) =>
    filter === 'all' ? true : tool.category === filter
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Alat Batch Dokumen &amp; Foto
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Proses banyak file sekaligus langsung di perangkat Anda. Aman, cepat,
            dan dapat diakses dari desktop maupun ponsel.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'image', label: 'Foto' },
              { id: 'pdf', label: 'PDF' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                filter === tab.id
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTools.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-700"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${
                      tool.category === 'image'
                        ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400'
                        : 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {tool.category}
                  </span>
                </div>

                <h2 className="text-base font-semibold text-slate-900 group-hover:text-violet-600 dark:text-slate-100 dark:group-hover:text-violet-400">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {tool.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-violet-600 dark:border-slate-800 dark:text-violet-400">
                <span>Buka alat</span>
                <span className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
