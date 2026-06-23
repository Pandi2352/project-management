export interface FontPreset {
  id: string;
  name: string;
  family: string;
}

export const FONT_PRESETS: FontPreset[] = [
  { id: 'jakarta', name: 'Jakarta Sans', family: "'Plus Jakarta Sans', sans-serif" },
  { id: 'outfit', name: 'Outfit', family: "'Outfit', sans-serif" },
  { id: 'inter', name: 'Inter', family: "'Inter', sans-serif" },
  { id: 'poppins', name: 'Poppins', family: "'Poppins', sans-serif" },
  { id: 'sora', name: 'Sora', family: "'Sora', sans-serif" },
];

export const applyFont = (fontId: string) => {
  const font = FONT_PRESETS.find((f) => f.id === fontId) || FONT_PRESETS[0];
  const root = document.documentElement;
  
  root.style.setProperty('--font-sans', font.family);
  localStorage.setItem('sprintiq_font', fontId);
};

export const getSavedFont = (): string => {
  return localStorage.getItem('sprintiq_font') || 'jakarta';
};
