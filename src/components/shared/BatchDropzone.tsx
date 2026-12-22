import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

interface BatchDropzoneProps {
  accept: string;
  multiple?: boolean;
  onFilesAdded: (files: File[]) => void;
}

export function BatchDropzone({
  accept,
  multiple = true,
  onFilesAdded,
}: BatchDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFilesAdded(Array.from(fileList));
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-10 ${
        isDragging
          ? 'border-violet-500 bg-violet-50/70 dark:border-violet-400 dark:bg-violet-950/30'
          : 'border-slate-300 bg-white hover:border-violet-400 hover:bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-violet-500 dark:hover:bg-slate-800/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400">
        <UploadCloud className="h-6 w-6" />
      </span>

      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 sm:text-base">
        Pilih atau seret file ke sini
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        Mendukung banyak file sekaligus • Diproses langsung di perangkat Anda
      </p>
    </div>
  );
}
