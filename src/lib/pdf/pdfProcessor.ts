import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface GeneratedFileResult {
  blob: Blob;
  outputName: string;
}

export async function mergePdfs(files: File[]): Promise<GeneratedFileResult> {
  const merged = await PDFDocument.create();

  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const copiedPages = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of copiedPages) {
      merged.addPage(page);
    }
  }

  const pdfBytes = await merged.save();
  return {
    blob: new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
    outputName: `merged-${Date.now()}.pdf`,
  };
}

export function parsePageRanges(rangeText: string, totalPages: number): number[] {
  const indices = new Set<number>();
  const parts = rangeText
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Math.max(1, Number(startStr));
      const end = Math.min(totalPages, Number(endStr));
      if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end) {
        for (let p = start; p <= end; p++) {
          indices.add(p - 1);
        }
      }
    } else {
      const pageNum = Number(part);
      if (!Number.isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
        indices.add(pageNum - 1);
      }
    }
  }

  return Array.from(indices).sort((a, b) => a - b);
}

export async function splitPdf(
  file: File,
  mode: 'all' | 'range',
  rangeText: string
): Promise<GeneratedFileResult[]> {
  const bytes = await file.arrayBuffer();
  const sourceDoc = await PDFDocument.load(bytes);
  const totalPages = sourceDoc.getPageCount();
  const baseName = file.name.replace(/\.pdf$/i, '');

  if (mode === 'range') {
    const selected = parsePageRanges(rangeText, totalPages);
    if (selected.length === 0) {
      throw new Error(
        `Rentang halaman tidak valid. Dokumen memiliki ${totalPages} halaman.`
      );
    }
    const outDoc = await PDFDocument.create();
    const pages = await outDoc.copyPages(sourceDoc, selected);
    for (const page of pages) {
      outDoc.addPage(page);
    }
    const pdfBytes = await outDoc.save();
    return [
      {
        blob: new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
        outputName: `${baseName}-extract.pdf`,
      },
    ];
  }

  const results: GeneratedFileResult[] = [];
  for (let i = 0; i < totalPages; i++) {
    const singleDoc = await PDFDocument.create();
    const [page] = await singleDoc.copyPages(sourceDoc, [i]);
    singleDoc.addPage(page);
    const pdfBytes = await singleDoc.save();
    results.push({
      blob: new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
      outputName: `${baseName}-page-${i + 1}.pdf`,
    });
  }
  return results;
}

async function fileToPngBytes(file: File): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Gagal menginisialisasi Canvas.');
    ctx.drawImage(bitmap, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (res) => (res ? resolve(res) : reject(new Error('Gagal konversi PNG.'))),
        'image/png'
      );
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}

export async function imagesToPdf(files: File[]): Promise<GeneratedFileResult> {
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const isJpeg = file.type === 'image/jpeg' || file.type === 'image/jpg';
    const isPng = file.type === 'image/png';

    const embedded = isJpeg
      ? await pdfDoc.embedJpg(await file.arrayBuffer())
      : isPng
        ? await pdfDoc.embedPng(await file.arrayBuffer())
        : await pdfDoc.embedPng(await fileToPngBytes(file));

    const page = pdfDoc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: embedded.width,
      height: embedded.height,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return {
    blob: new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
    outputName: `images-${Date.now()}.pdf`,
  };
}

export async function pdfToImages(
  file: File,
  format: 'image/png' | 'image/jpeg' = 'image/png',
  scale = 1.5
): Promise<GeneratedFileResult[]> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const baseName = file.name.replace(/\.pdf$/i, '');
  const ext = format === 'image/png' ? 'png' : 'jpg';
  const results: GeneratedFileResult[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Gagal menginisialisasi Canvas.');

    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (res) => (res ? resolve(res) : reject(new Error('Gagal render halaman.'))),
        format,
        format === 'image/jpeg' ? 0.9 : undefined
      );
    });

    results.push({
      blob,
      outputName: `${baseName}-page-${pageNum}.${ext}`,
    });
  }

  return results;
}
