export type ImageOutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ImageProcessOptions {
  /** Target MIME type; if omitted, keeps original (falling back to image/jpeg). */
  targetFormat?: ImageOutputFormat;
  /** Quality between 0.1 and 1.0 (applies to JPEG and WebP). */
  quality: number;
  /** Optional max width or height in pixels; preserves aspect ratio. */
  maxDimension?: number;
  /** Background color used when converting transparent images to JPEG. */
  jpegBackground?: string;
}

export interface ProcessedImageResult {
  blob: Blob;
  outputName: string;
  outputSize: number;
}

const FORMAT_EXT: Record<ImageOutputFormat, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function resolveOutputFormat(
  fileType: string,
  targetFormat?: ImageOutputFormat
): ImageOutputFormat {
  if (targetFormat) return targetFormat;
  if (
    fileType === 'image/jpeg' ||
    fileType === 'image/png' ||
    fileType === 'image/webp'
  ) {
    return fileType;
  }
  return 'image/jpeg';
}

function buildOutputName(originalName: string, format: ImageOutputFormat): string {
  const dotIdx = originalName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  return `${baseName}.${FORMAT_EXT[format]}`;
}

export async function processImageFile(
  file: File,
  options: ImageProcessOptions
): Promise<ProcessedImageResult> {
  const format = resolveOutputFormat(file.type, options.targetFormat);
  const bitmap = await createImageBitmap(file);

  try {
    let width = bitmap.width;
    let height = bitmap.height;

    if (options.maxDimension && options.maxDimension > 0) {
      const maxSide = Math.max(width, height);
      if (maxSide > options.maxDimension) {
        const scale = options.maxDimension / maxSide;
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Gagal menginisialisasi Canvas 2D.');
    }

    if (format === 'image/jpeg') {
      ctx.fillStyle = options.jpegBackground ?? '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Gagal mengonversi gambar.'));
          }
        },
        format,
        format === 'image/png' ? undefined : options.quality
      );
    });

    return {
      blob,
      outputName: buildOutputName(file.name, format),
      outputSize: blob.size,
    };
  } finally {
    bitmap.close();
  }
}
