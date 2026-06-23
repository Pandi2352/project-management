import React, { useState } from 'react';
import { Plus, Trash2, Tag, ListChecks, Check } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { LABEL_PALETTE, labelChip } from '../../utils/labels';
import type { ProjectLabel, CustomFieldDef, CustomFieldType } from '../../types/projects';

interface ProjectConfigTabProps {
  labels: ProjectLabel[];
  customFields: CustomFieldDef[];
  isSaving?: boolean;
  onSave: (labels: ProjectLabel[], customFields: CustomFieldDef[]) => void;
}

const FIELD_TYPE_OPTIONS: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Dropdown' },
  { value: 'checkbox', label: 'Checkbox' },
];

function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `field_${Date.now()}`;
}

export const ProjectConfigTab: React.FC<ProjectConfigTabProps> = ({
  labels: initialLabels,
  customFields: initialFields,
  isSaving,
  onSave,
}) => {
  const [labels, setLabels] = useState<ProjectLabel[]>(initialLabels ?? []);
  const [fields, setFields] = useState<CustomFieldDef[]>(initialFields ?? []);

  /* ── Labels ── */
  const addLabel = () => setLabels((l) => [...l, { name: '', color: 'blue' }]);
  const updateLabel = (i: number, patch: Partial<ProjectLabel>) =>
    setLabels((l) => l.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const removeLabel = (i: number) => setLabels((l) => l.filter((_, idx) => idx !== i));

  /* ── Custom fields ── */
  const addField = () =>
    setFields((f) => [...f, { key: '', label: '', type: 'text', options: [] }]);
  const updateField = (i: number, patch: Partial<CustomFieldDef>) =>
    setFields((f) => f.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const removeField = (i: number) => setFields((f) => f.filter((_, idx) => idx !== i));

  const handleSave = () => {
    const cleanLabels = labels
      .map((l) => ({ name: l.name.trim(), color: l.color }))
      .filter((l) => l.name);
    const cleanFields = fields
      .filter((f) => f.label.trim())
      .map((f) => ({
        key: f.key || slugify(f.label),
        label: f.label.trim(),
        type: f.type,
        options: f.type === 'select' ? (f.options ?? []).filter(Boolean) : undefined,
      }));
    onSave(cleanLabels, cleanFields);
  };

  return (
    <div className="space-y-8">
      {/* Labels catalogue */}
      <section>
        <div className="mb-1 flex items-center gap-2">
          <Tag className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-800">Label catalogue</h3>
        </div>
        <p className="mb-3 text-xs text-slate-400">
          Define reusable, color-coded labels for this project's tasks.
        </p>

        <div className="space-y-2.5">
          {labels.length === 0 && (
            <p className="rounded-md border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400">
              No labels yet. Add one below.
            </p>
          )}
          {labels.map((label, i) => (
            <div key={i} className="rounded-md border border-slate-200 bg-slate-50/40 p-3">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <Input
                    value={label.name}
                    onChange={(e) => updateLabel(i, { name: e.target.value })}
                    placeholder="Label name"
                  />
                </div>
                {label.name.trim() && (
                  <span className={`inline-flex shrink-0 items-center text-[11px] font-semibold border rounded px-2 py-1 ${labelChip(label.name, labels)}`}>
                    {label.name}
                  </span>
                )}
                <button
                  onClick={() => removeLabel(i)}
                  className="shrink-0 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                  title="Remove label"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {LABEL_PALETTE.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    title={c.name}
                    onClick={() => updateLabel(i, { color: c.key })}
                    className={`h-6 w-6 rounded-full ${c.dot} flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                      label.color === c.key ? 'ring-2 ring-offset-2 ring-slate-400' : ''
                    }`}
                  >
                    {label.color === c.key && <Check className="h-3.5 w-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={addLabel}
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-primary/50 hover:text-primary cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add label
        </button>
      </section>

      {/* Custom fields */}
      <section>
        <div className="mb-1 flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-800">Custom fields</h3>
        </div>
        <p className="mb-3 text-xs text-slate-400">
          Extra fields shown on every task in this project.
        </p>

        <div className="space-y-2.5">
          {fields.length === 0 && (
            <p className="rounded-md border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400">
              No custom fields yet.
            </p>
          )}
          {fields.map((field, i) => (
            <div key={i} className="rounded-md border border-slate-200 bg-slate-50/40 p-3">
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Input
                    label="Field label"
                    value={field.label}
                    onChange={(e) => updateField(i, { label: e.target.value })}
                    placeholder="e.g. Environment"
                  />
                </div>
                <div className="w-40 shrink-0">
                  <Select
                    label="Type"
                    options={FIELD_TYPE_OPTIONS}
                    value={field.type}
                    onChange={(val) => updateField(i, { type: val as CustomFieldType })}
                  />
                </div>
                <button
                  onClick={() => removeField(i)}
                  className="mb-1 shrink-0 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                  title="Remove field"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {field.type === 'select' && (
                <div className="mt-2.5">
                  <Input
                    label="Options (comma separated)"
                    value={(field.options ?? []).join(', ')}
                    onChange={(e) =>
                      updateField(i, { options: e.target.value.split(',').map((o) => o.trim()) })
                    }
                    placeholder="Low, Medium, High"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={addField}
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-primary/50 hover:text-primary cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add field
        </button>
      </section>

      <div className="flex justify-end border-t border-slate-100 pt-4">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save configuration'}
        </Button>
      </div>
    </div>
  );
};
