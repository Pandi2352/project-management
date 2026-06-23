/** Cover gradient palette for task cards (Trello-style covers). */
export const TASK_COVERS: { key: string; label: string; className: string }[] = [
  { key: 'sunset', label: 'Sunset', className: 'bg-gradient-to-r from-amber-400 to-rose-500' },
  { key: 'ocean', label: 'Ocean', className: 'bg-gradient-to-r from-sky-400 to-indigo-500' },
  { key: 'forest', label: 'Forest', className: 'bg-gradient-to-r from-emerald-400 to-teal-500' },
  { key: 'grape', label: 'Grape', className: 'bg-gradient-to-r from-fuchsia-500 to-purple-600' },
  { key: 'fire', label: 'Fire', className: 'bg-gradient-to-r from-orange-500 to-red-600' },
  { key: 'sky', label: 'Sky', className: 'bg-gradient-to-r from-cyan-400 to-blue-500' },
  { key: 'slate', label: 'Slate', className: 'bg-gradient-to-r from-slate-500 to-slate-700' },
];

export const coverClass = (key: string): string =>
  TASK_COVERS.find((c) => c.key === key)?.className ?? '';
