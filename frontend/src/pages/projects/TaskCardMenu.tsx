import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MoreHorizontal, Flag, Tag, Link2, Hash, ArrowRightLeft, Image, Archive, Trash2, X, Check,
} from 'lucide-react';
import { useToast } from '../../components/common/toast/ToastContext';
import { TASK_COVERS } from './taskCovers';
import { labelChip } from '../../utils/labels';
import type { Task, TaskPayload, TaskStatus } from '../../types/tracking';
import type { ProjectLabel } from '../../types/projects';

interface TaskCardMenuProps {
  task: Task;
  projectId: string;
  catalogue?: ProjectLabel[];
  onPatch: (payload: Partial<TaskPayload>) => void;
  onDelete: () => void;
}

const STATUS_LABELS: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'DONE', label: 'Done' },
];

export const TaskCardMenu: React.FC<TaskCardMenuProps> = ({ task, projectId, catalogue = [], onPatch, onDelete }) => {
  const toast = useToast();
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  } | null>(null);
  const [labelInput, setLabelInput] = useState('');
  const labels = task.labels ?? [];

  const MENU_W = 248;

  // Position the menu under the button, but flip it above and cap its height
  // when there isn't enough room — so it never gets clipped by the window.
  const place = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const margin = 8;
    const left = Math.max(margin, Math.min(r.right - MENU_W, window.innerWidth - MENU_W - margin));
    const spaceBelow = window.innerHeight - r.bottom - margin;
    const spaceAbove = r.top - margin;
    const cap = window.innerHeight * 0.85;
    if (spaceBelow < 300 && spaceAbove > spaceBelow) {
      // open upward, anchored to the button's top
      setCoords({ left, bottom: window.innerHeight - r.top + 6, maxHeight: Math.min(spaceAbove, cap) });
    } else {
      setCoords({ left, top: r.bottom + 6, maxHeight: Math.min(spaceBelow, cap) });
    }
  };
  const openMenu = (e: React.MouseEvent) => { e.stopPropagation(); place(); setOpen(true); };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const reposition = () => place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open]);

  const patch = (payload: Partial<TaskPayload>, close = true) => { onPatch(payload); if (close) setOpen(false); };

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text).then(
      () => toast.success(`${what} copied`),
      () => toast.error('Copy failed'),
    );
    setOpen(false);
  };

  const addLabel = () => {
    const v = labelInput.trim();
    if (!v) return;
    if (!labels.includes(v)) onPatch({ labels: [...labels, v] });
    setLabelInput('');
  };
  const removeLabel = (l: string) => onPatch({ labels: labels.filter((x) => x !== l) });
  const toggleLabel = (l: string) =>
    onPatch({ labels: labels.includes(l) ? labels.filter((x) => x !== l) : [...labels, l] });

  // Catalogue labels not yet applied (offered as quick-pick chips).
  const unusedCatalogue = catalogue.filter((c) => !labels.includes(c.name));

  const Item: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }> = ({ icon, label, onClick, danger }) => (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer text-left ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      {icon}{label}
    </button>
  );

  return (
    <>
      <button
        ref={btnRef}
        onClick={openMenu}
        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
        title="Actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && coords && createPortal(
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: coords.top,
            bottom: coords.bottom,
            left: coords.left,
            width: MENU_W,
            maxHeight: coords.maxHeight,
          }}
          onClick={(e) => e.stopPropagation()}
          className="z-[1000] overflow-y-auto rounded-lg border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-900/10"
        >
          <Item
            icon={<Flag className={`h-3.5 w-3.5 ${task.flagged ? 'text-red-500 fill-red-500' : ''}`} />}
            label={task.flagged ? 'Remove flag' : 'Add flag'}
            onClick={() => patch({ flagged: !task.flagged })}
          />

          {/* Labels */}
          <div className="px-3 py-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              <Tag className="h-3 w-3" /> Labels
            </div>
            {labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {labels.map((l) => (
                  <span key={l} className={`inline-flex items-center gap-1 text-[10px] font-semibold border rounded px-1.5 py-0.5 ${labelChip(l, catalogue)}`}>
                    {l}
                    <button onClick={(e) => { e.stopPropagation(); removeLabel(l); }} className="opacity-60 hover:opacity-100 cursor-pointer"><X className="h-2.5 w-2.5" /></button>
                  </span>
                ))}
              </div>
            )}
            {unusedCatalogue.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {unusedCatalogue.map((c) => (
                  <button key={c.name} onClick={(e) => { e.stopPropagation(); toggleLabel(c.name); }}
                    className={`inline-flex items-center text-[10px] font-semibold border border-dashed rounded px-1.5 py-0.5 opacity-70 hover:opacity-100 cursor-pointer ${labelChip(c.name, catalogue)}`}>
                    + {c.name}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1">
              <input
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLabel(); } }}
                placeholder="Add label…"
                className="flex-1 text-xs border border-slate-200 rounded px-2 py-1 focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          <Item icon={<Link2 className="h-3.5 w-3.5" />} label="Copy link"
            onClick={() => copy(`${window.location.origin}/projects/${projectId}?task=${task.key || task.id}`, 'Link')} />
          <Item icon={<Hash className="h-3.5 w-3.5" />} label="Copy key"
            onClick={() => copy(task.key || task.id, 'Key')} />

          <div className="border-t border-slate-100 my-1" />

          {/* Change status */}
          <div className="px-3 py-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              <ArrowRightLeft className="h-3 w-3" /> Change status
            </div>
            <div className="grid grid-cols-2 gap-1">
              {STATUS_LABELS.map((s) => (
                <button key={s.value}
                  onClick={(e) => { e.stopPropagation(); patch({ status: s.value }); }}
                  className={`flex items-center justify-center gap-1 text-[11px] font-semibold rounded px-2 py-1 border cursor-pointer transition-colors ${
                    task.status === s.value ? 'bg-primary-glow/15 border-primary/30 text-primary' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                  {task.status === s.value && <Check className="h-3 w-3" />}{s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          {/* Select cover */}
          <div className="px-3 py-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              <Image className="h-3 w-3" /> Cover
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={(e) => { e.stopPropagation(); patch({ cover: '' }); }}
                className={`h-6 w-9 rounded border flex items-center justify-center text-[9px] text-slate-400 cursor-pointer ${task.cover === '' ? 'border-primary ring-1 ring-primary/30' : 'border-slate-200'}`}>
                None
              </button>
              {TASK_COVERS.map((c) => (
                <button key={c.key} title={c.label}
                  onClick={(e) => { e.stopPropagation(); patch({ cover: c.key }); }}
                  className={`h-6 w-9 rounded ${c.className} cursor-pointer ${task.cover === c.key ? 'ring-2 ring-offset-1 ring-primary' : ''}`} />
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 my-1" />

          <Item icon={<Archive className="h-3.5 w-3.5" />} label="Archive"
            onClick={() => { patch({ archived: true }, false); setOpen(false); toast.success('Task archived'); }} />
          <Item icon={<Trash2 className="h-3.5 w-3.5" />} label="Delete" danger
            onClick={() => { setOpen(false); onDelete(); }} />
        </div>,
        document.body,
      )}
    </>
  );
};
