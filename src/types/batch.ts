export type ToolId =
  | 'hub'
  | 'image-compress'
  | 'image-convert'
  | 'pdf-merge'
  | 'pdf-split'
  | 'images-to-pdf'
  | 'pdf-to-images'
  | 'batch-rename';

export type FileStatus = 'waiting' | 'processing' | 'done' | 'error';

export interface BatchFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
  status: FileStatus;
  progress: number;
  errorMessage?: string;
  outputSize?: number;
  outputBlob?: Blob;
  outputName?: string;
}

export interface ToolDefinition {
  id: Exclude<ToolId, 'hub'>;
  title: string;
  description: string;
  category: 'image' | 'pdf' | 'utility';
  accept: string;
  ready: boolean;
}
