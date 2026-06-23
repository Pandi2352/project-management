import React, { useState, useEffect, useRef } from 'react';
import { Palette, Check, ChevronDown } from 'lucide-react';
import { THEME_PRESETS, applyTheme, getSavedTheme } from '../../utils/theme';
import { getSavedFont } from '../../utils/font';
import { useAuth } from '../../context/AuthContext';
import { useUpdateProfile } from '../../hooks/useProfile';

export const ThemeSelector: React.FC = () => {
  const { user } = useAuth();
  const serverTheme = user?.preferences?.theme;
  const [currentThemeId, setCurrentThemeId] = useState(serverTheme || getSavedTheme());
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const updateProfile = useUpdateProfile();

  // Sync with server preferences when the user changes
  useEffect(() => {
    if (serverTheme) {
      setCurrentThemeId(serverTheme);
    }
  }, [serverTheme]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectTheme = (themeId: string) => {
    applyTheme(themeId);
    setCurrentThemeId(themeId);
    setIsOpen(false);
    updateProfile.mutate({ preferences: { theme: themeId, font: user?.preferences?.font || getSavedFont() } });
  };

  const activePreset = THEME_PRESETS.find(p => p.id === currentThemeId) || THEME_PRESETS[0];

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Current Theme Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-slate-100/80 border border-slate-200/50 text-slate-600 hover:text-slate-900 transition-all cursor-pointer select-none text-xs font-semibold"
      >
        <Palette className="h-3.5 w-3.5 text-slate-500" />
        <span className="hidden sm:inline">Theme:</span>
        <div className="flex items-center gap-1.5">
          {/* Theme Gradient Preview Dot */}
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: activePreset.primary
            }}
          />
          <span className="font-bold text-slate-800 hidden sm:inline">{activePreset.name}</span>
        </div>
        <ChevronDown className={`h-3 w-3 opacity-60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Options List */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-48 rounded-md border border-slate-200/60 bg-white/95 backdrop-blur-md py-1 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="px-3 py-1 border-b border-slate-100 mb-1 select-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Select Accent Theme
            </span>
          </div>
          
          {THEME_PRESETS.map((preset) => {
            const isSelected = preset.id === currentThemeId;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectTheme(preset.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer transition-colors text-left ${
                  isSelected ? 'bg-indigo-50/30 text-indigo-950 font-bold' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{
                      backgroundColor: preset.primary
                    }}
                  />
                  <span>{preset.name}</span>
                </div>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 text-indigo-600 font-bold" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
