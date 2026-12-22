export interface RenameOptions {
  prefix: string;
  suffix: string;
  findText: string;
  replaceText: string;
  addNumbering: boolean;
  caseMode: 'original' | 'lower' | 'upper';
}

export function buildRenamedFilename(
  originalName: string,
  index: number,
  options: RenameOptions
): string {
  const dotIdx = originalName.lastIndexOf('.');
  let base = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const ext = dotIdx > 0 ? originalName.slice(dotIdx) : '';

  if (options.findText) {
    base = base.split(options.findText).join(options.replaceText);
  }

  if (options.caseMode === 'lower') {
    base = base.toLowerCase();
  } else if (options.caseMode === 'upper') {
    base = base.toUpperCase();
  }

  const numPart = options.addNumbering
    ? `-${String(index + 1).padStart(2, '0')}`
    : '';

  return `${options.prefix}${base}${options.suffix}${numPart}${ext}`;
}
