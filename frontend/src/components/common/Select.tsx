import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { Avatar } from './Avatar';

export interface SelectOption {
  value: string;
  label: string;
  avatarName?: string; // Optional avatar preview for PM selectors!
}

interface SelectProps {
  label?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select option',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Position the portaled menu directly under the trigger.
  const updateCoords = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setCoords({ top: r.bottom + 4, left: r.left, width: r.width });
  }, []);

  const openMenu = () => {
    updateCoords();
    setIsOpen(true);
  };

  // Close on outside click (trigger OR portaled menu are "inside").
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setIsOpen(false);
    };
    // Reposition while open; close isn't necessary since position follows.
    const handleReposition = () => updateCoords();
    document.addEventListener('mousedown', handleClick);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [isOpen, updateCoords]);

  return (
    <div className={`relative w-full ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider select-none">
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        className="flex items-center justify-between w-full rounded-md border border-slate-300 bg-white h-[38px] px-3 text-sm text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 transition-all cursor-pointer text-left font-semibold select-none"
      >
        {selectedOption ? (
          <div className="flex items-center gap-2 min-w-0">
            {selectedOption.avatarName && <Avatar name={selectedOption.avatarName} size="xs" />}
            <span className="text-slate-800 font-semibold truncate">{selectedOption.label}</span>
          </div>
        ) : (
          <span className="text-slate-400 font-medium">{placeholder}</span>
        )}
        <ChevronDown className={`h-4 w-4 opacity-60 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
            className="max-h-60 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 z-[1000] shadow-lg shadow-slate-900/10"
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400 italic">No options available</div>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors text-left ${
                      isSelected ? 'bg-primary-glow/15 text-primary font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.avatarName && <Avatar name={opt.avatarName} size="xs" />}
                      <span className="truncate">{opt.label}</span>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};
