import type { ProjectLabel } from '../types/projects';

/**
 * Fixed label color palette. `key` is what's stored on the project label
 * catalogue; the class strings are static so Tailwind keeps them in the build.
 */
export interface LabelColor {
  key: string;
  name: string;
  chip: string; // pill background + text + border
  dot: string; // solid swatch (for the picker)
}

export const LABEL_PALETTE: LabelColor[] = [
  { key: 'slate', name: 'Slate', chip: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' },
  { key: 'red', name: 'Red', chip: 'bg-red-100 text-red-700 border-red-200', dot: 'bg-red-500' },
  { key: 'orange', name: 'Orange', chip: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  { key: 'amber', name: 'Amber', chip: 'bg-amber-100 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  { key: 'green', name: 'Green', chip: 'bg-green-100 text-green-700 border-green-200', dot: 'bg-green-500' },
  { key: 'emerald', name: 'Emerald', chip: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  { key: 'cyan', name: 'Cyan', chip: 'bg-cyan-100 text-cyan-700 border-cyan-200', dot: 'bg-cyan-500' },
  { key: 'blue', name: 'Blue', chip: 'bg-blue-100 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  { key: 'indigo', name: 'Indigo', chip: 'bg-indigo-100 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  { key: 'violet', name: 'Violet', chip: 'bg-violet-100 text-violet-700 border-violet-200', dot: 'bg-violet-500' },
  { key: 'fuchsia', name: 'Fuchsia', chip: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200', dot: 'bg-fuchsia-500' },
  { key: 'rose', name: 'Rose', chip: 'bg-rose-100 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
];

const FALLBACK = LABEL_PALETTE[0];

export function colorByKey(key: string): LabelColor {
  return LABEL_PALETTE.find((c) => c.key === key) ?? FALLBACK;
}

/** Deterministic palette pick for labels not present in the catalogue. */
function hashColor(name: string): LabelColor {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  // Skip slate (index 0) so hashed labels are visibly colored.
  return LABEL_PALETTE[1 + (Math.abs(hash) % (LABEL_PALETTE.length - 1))];
}

/**
 * Resolve the chip classes for a label name: use the project catalogue color if
 * defined, otherwise fall back to a stable hash-based color.
 */
export function labelChip(name: string, catalogue?: ProjectLabel[]): string {
  const defined = catalogue?.find((l) => l.name === name);
  if (defined) return colorByKey(defined.color).chip;
  return hashColor(name).chip;
}
