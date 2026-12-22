import { useState } from 'react';
import { Archive, Download, Loader2, Play } from 'lucide-react';
import { formatBytes, generateFileId } from '../../lib/format';
import {
  processImageFile,
  type ImageOutputFormat,
} from '../../lib/image/imageProcessor';
import {
  imagesToPdf,
  mergePdfs,
  pdfToImages,
  splitPdf,
  type GeneratedFileResult,
} from '../../lib/pdf/pdfProcessor';
import {
  buildRenamedFilename,
  type RenameOptions,
} from '../../lib/rename/renameHelper';
import { downloadAllAsZip, downloadBlob } from '../../lib/zip/downloadHelpers';
import type { BatchFileItem, ToolDefinition } from '../../types/batch';
import { BatchDropzone } from '../shared/BatchDropzone';
import { FileQueueList } from '../shared/FileQueueList';

interface ToolWorkspaceProps {
  tool: ToolDefinition;
}

export function ToolWorkspace({ tool }: ToolWorkspaceProps) {
  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfOutputs, setPdfOutputs] = useState<GeneratedFileResult[]>([]);

  // Image settings
  const [quality, setQuality] = useState(80);
  const [maxDimension, setMaxDimension] = useState<number>(0);
  const [targetFormat, setTargetFormat] =
    useState<ImageOutputFormat>('image/webp');
  const [jpegBackground, setJpegBackground] = useState('#ffffff');

  // PDF settings
  const [splitMode, setSplitMode] = useState<'all' | 'range'>('all');
  const [rangeText, setRangeText] = useState('1-2');
  const [pdfImageFormat, setPdfImageFormat] = useState<
    'image/png' | 'image/jpeg'
  >('image/png');

  // Rename settings
  const [renameOpts, setRenameOpts] = useState<RenameOptions>({
    prefix: '',
    suffix: '',
    findText: '',
    replaceText: '',
    addNumbering: true,
    caseMode: 'original',
  });

  const isImageTool =
    tool.id === 'image-compress' || tool.id === 'image-convert';
  const isRenameTool = tool.id === 'batch-rename';

  const handleFilesAdded = (files: File[]) => {
    setErrorMsg(null);
    setPdfOutputs([]);
    const newItems: BatchFileItem[] = files.map((file) => ({
      id: generateFileId(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'waiting',
      progress: 0,
    }));
    setItems((prev) => [...prev, ...newItems]);
  };

  const handleRemove = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleProcess = async () => {
    if (items.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setErrorMsg(null);
    setPdfOutputs([]);

    if (isImageTool) {
      for (const item of items) {
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, status: 'processing', errorMessage: undefined }
              : entry
          )
        );

        try {
          const result = await processImageFile(item.file, {
            targetFormat:
              tool.id === 'image-convert' ? targetFormat : undefined,
            quality: quality / 100,
            maxDimension:
              tool.id === 'image-compress' && maxDimension > 0
                ? maxDimension
                : undefined,
            jpegBackground,
          });

          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: 'done',
                    progress: 100,
                    outputBlob: result.blob,
                    outputName: result.outputName,
                    outputSize: result.outputSize,
                  }
                : entry
            )
          );
        } catch (err) {
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: 'error',
                    errorMessage:
                      err instanceof Error
                        ? err.message
                        : 'Gagal memproses file',
                  }
                : entry
            )
          );
        }
      }
      setIsProcessing(false);
      return;
    }

    if (isRenameTool) {
      setItems((prev) =>
        prev.map((entry, idx) => ({
          ...entry,
          status: 'done',
          progress: 100,
          outputBlob: entry.file,
          outputName: buildRenamedFilename(entry.name, idx, renameOpts),
          outputSize: entry.size,
        }))
      );
      setIsProcessing(false);
      return;
    }

    // PDF Tools
    setItems((prev) =>
      prev.map((entry) => ({ ...entry, status: 'processing' }))
    );

    try {
      const files = items.map((i) => i.file);
      let results: GeneratedFileResult[] = [];

      if (tool.id === 'pdf-merge') {
        results = [await mergePdfs(files)];
      } else if (tool.id === 'images-to-pdf') {
        results = [await imagesToPdf(files)];
      } else if (tool.id === 'pdf-split') {
        for (const f of files) {
          const splitRes = await splitPdf(f, splitMode, rangeText);
          results.push(...splitRes);
        }
      } else if (tool.id === 'pdf-to-images') {
        for (const f of files) {
          const imgRes = await pdfToImages(f, pdfImageFormat);
          results.push(...imgRes);
        }
      }

      setPdfOutputs(results);
      setItems((prev) =>
        prev.map((entry) => ({ ...entry, status: 'done', progress: 100 }))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memproses dokumen PDF.'
      );
      setItems((prev) =>
        prev.map((entry) => ({ ...entry, status: 'error' }))
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const doneItems = items.filter((i) => i.status === 'done' && i.outputBlob);
  const totalInputBytes = doneItems.reduce((sum, i) => sum + i.size, 0);
  const totalOutputBytes = doneItems.reduce(
    (sum, i) => sum + (i.outputSize ?? i.size),
    0
  );
  const savedPercent =
    totalInputBytes > 0
      ? Math.round(
          ((totalInputBytes - totalOutputBytes) / totalInputBytes) * 100
        )
      : 0;

  const handleDownloadPdfResults = async () => {
    if (pdfOutputs.length === 0) return;
    if (pdfOutputs.length === 1) {
      downloadBlob(pdfOutputs[0].blob, pdfOutputs[0].outputName);
      return;
    }
    const zipItems: BatchFileItem[] = pdfOutputs.map((out, idx) => ({
      id: `${idx}`,
      file: new File([out.blob], out.outputName),
      name: out.outputName,
      size: out.blob.size,
      type: out.blob.type,
      status: 'done',
      progress: 100,
      outputBlob: out.blob,
      outputName: out.outputName,
      outputSize: out.blob.size,
    }));
    await downloadAllAsZip(zipItems, `${tool.id}-${Date.now()}.zip`);
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold sm:text-2xl">{tool.title}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {tool.description}
        </p>
      </div>

      <div className="space-y-4">
        <BatchDropzone accept={tool.accept} onFilesAdded={handleFilesAdded} />

        {isImageTool && items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
            {tool.id === 'image-convert' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Format Tujuan
                </label>
                <select
                  value={targetFormat}
                  onChange={(e) =>
                    setTargetFormat(e.target.value as ImageOutputFormat)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="image/webp">WebP (Ukuran kecil)</option>
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG (Lossless)</option>
                </select>
              </div>
            )}

            {tool.id === 'image-compress' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Batas Dimensi Maksimal
                </label>
                <select
                  value={maxDimension}
                  onChange={(e) => setMaxDimension(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value={0}>Ukuran Asli</option>
                  <option value={1920}>1920 px (Full HD)</option>
                  <option value={1280}>1280 px (HD)</option>
                  <option value={800}>800 px (Ringan)</option>
                </select>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Kualitas
                </label>
                <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                  {quality}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </div>

            {tool.id === 'image-convert' && targetFormat === 'image/jpeg' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Latar Transparan (untuk JPG)
                </label>
                <select
                  value={jpegBackground}
                  onChange={(e) => setJpegBackground(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="#ffffff">Putih</option>
                  <option value="#000000">Hitam</option>
                </select>
              </div>
            )}
          </div>
        )}

        {tool.id === 'pdf-split' && items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Mode Pisah PDF
              </label>
              <select
                value={splitMode}
                onChange={(e) =>
                  setSplitMode(e.target.value as 'all' | 'range')
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Pisah semua halaman (1 file/halaman)</option>
                <option value="range">Ekstrak rentang halaman tertentu</option>
              </select>
            </div>

            {splitMode === 'range' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Rentang Halaman (contoh: 1-3, 5)
                </label>
                <input
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  placeholder="1-3, 5"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}
          </div>
        )}

        {tool.id === 'pdf-to-images' && items.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Format Gambar Output
            </label>
            <select
              value={pdfImageFormat}
              onChange={(e) =>
                setPdfImageFormat(
                  e.target.value as 'image/png' | 'image/jpeg'
                )
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 sm:w-64"
            >
              <option value="image/png">PNG (Tajam)</option>
              <option value="image/jpeg">JPG (Ukuran kecil)</option>
            </select>
          </div>
        )}

        {isRenameTool && items.length > 0 && (
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Prefix (Awalan)
              </label>
              <input
                type="text"
                value={renameOpts.prefix}
                onChange={(e) =>
                  setRenameOpts((p) => ({ ...p, prefix: e.target.value }))
                }
                placeholder="misal: dokumen-"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Suffix (Akhiran)
              </label>
              <input
                type="text"
                value={renameOpts.suffix}
                onChange={(e) =>
                  setRenameOpts((p) => ({ ...p, suffix: e.target.value }))
                }
                placeholder="misal: -final"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Cari Teks
              </label>
              <input
                type="text"
                value={renameOpts.findText}
                onChange={(e) =>
                  setRenameOpts((p) => ({ ...p, findText: e.target.value }))
                }
                placeholder="teks yang diganti"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Ganti Dengan
              </label>
              <input
                type="text"
                value={renameOpts.replaceText}
                onChange={(e) =>
                  setRenameOpts((p) => ({ ...p, replaceText: e.target.value }))
                }
                placeholder="teks pengganti"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Format Huruf
              </label>
              <select
                value={renameOpts.caseMode}
                onChange={(e) =>
                  setRenameOpts((p) => ({
                    ...p,
                    caseMode: e.target.value as RenameOptions['caseMode'],
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="original">Asli</option>
                <option value="lower">huruf kecil (lowercase)</option>
                <option value="upper">HURUF BESAR (UPPERCASE)</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 self-end py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={renameOpts.addNumbering}
                onChange={(e) =>
                  setRenameOpts((p) => ({
                    ...p,
                    addNumbering: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Tambah penomoran otomatis (-01, -02, ...)</span>
            </label>
          </div>
        )}

        <FileQueueList
          items={items}
          allowReorder={tool.id === 'pdf-merge' || tool.id === 'images-to-pdf'}
          onRemove={handleRemove}
          onMove={handleMove}
          onClearAll={() => {
            setItems([]);
            setPdfOutputs([]);
            setErrorMsg(null);
          }}
        />

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {items.length > 0 && (
          <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:static sm:flex-row sm:items-center sm:justify-between sm:shadow-none">
            <div className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              {isImageTool ? (
                doneItems.length > 0 ? (
                  <span>
                    Selesai {doneItems.length}/{items.length} file •{' '}
                    <strong>{formatBytes(totalInputBytes)}</strong> →{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {formatBytes(totalOutputBytes)}
                    </strong>{' '}
                    (
                    {savedPercent >= 0
                      ? `Hemat ${savedPercent}%`
                      : `+${Math.abs(savedPercent)}%`}
                    )
                  </span>
                ) : (
                  <span>Siap memproses {items.length} foto secara lokal.</span>
                )
              ) : pdfOutputs.length > 0 ? (
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Berhasil! {pdfOutputs.length} file siap diunduh.
                </span>
              ) : (
                <span>Siap memproses {items.length} file secara lokal.</span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {(isImageTool || isRenameTool) && doneItems.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadAllAsZip(
                      doneItems,
                      `${tool.id}-${Date.now()}.zip`
                    )
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 sm:w-auto"
                >
                  <Archive className="h-4 w-4" />
                  <span>Unduh Semua (.zip)</span>
                </button>
              )}

              {!isImageTool && pdfOutputs.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadPdfResults}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {pdfOutputs.length > 1
                      ? `Unduh Semua (.zip)`
                      : `Unduh Hasil`}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleProcess}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50 sm:w-auto"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Proses {items.length} File</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
