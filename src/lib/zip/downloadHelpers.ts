import JSZip from 'jszip';
import type { BatchFileItem } from '../../types/batch';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAllAsZip(
  items: BatchFileItem[],
  zipFilename: string
): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of items) {
    if (item.status !== 'done' || !item.outputBlob) continue;

    const rawName = item.outputName ?? item.name;
    const count = usedNames.get(rawName) ?? 0;
    usedNames.set(rawName, count + 1);

    let finalName = rawName;
    if (count > 0) {
      const dotIdx = rawName.lastIndexOf('.');
      finalName =
        dotIdx > 0
          ? `${rawName.slice(0, dotIdx)} (${count})${rawName.slice(dotIdx)}`
          : `${rawName} (${count})`;
    }

    zip.file(finalName, item.outputBlob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipBlob, zipFilename);
}
