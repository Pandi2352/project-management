export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryGlow: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    primary: '#6366f1',
    primaryLight: '#ede9fe',
    primaryDark: '#4f46e5',
    primaryGlow: 'rgba(99, 102, 241, 0.15)',
  },
  {
    id: 'aurora-emerald',
    name: 'Aurora Emerald',
    primary: '#10b981',
    primaryLight: '#d1fae5',
    primaryDark: '#059669',
    primaryGlow: 'rgba(16, 185, 129, 0.15)',
  },
  {
    id: 'sunset-rose',
    name: 'Sunset Rose',
    primary: '#f43f5e',
    primaryLight: '#ffe4e6',
    primaryDark: '#e11d48',
    primaryGlow: 'rgba(244, 63, 94, 0.15)',
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    primary: '#0ea5e9',
    primaryLight: '#e0f2fe',
    primaryDark: '#0284c7',
    primaryGlow: 'rgba(14, 165, 233, 0.15)',
  },
  {
    id: 'midnight-purple',
    name: 'Midnight Purple',
    primary: '#8b5cf6',
    primaryLight: '#f3e8ff',
    primaryDark: '#7c3aed',
    primaryGlow: 'rgba(139, 92, 246, 0.15)',
  },
];

export const applyTheme = (themeId: string) => {
  const theme = THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];
  const root = document.documentElement;
  
  root.style.setProperty('--theme-primary', theme.primary);
  root.style.setProperty('--theme-primary-light', theme.primaryLight);
  root.style.setProperty('--theme-primary-dark', theme.primaryDark);
  root.style.setProperty('--theme-primary-glow', theme.primaryGlow);
  
  localStorage.setItem('sprintiq_theme', themeId);
};

export const getSavedTheme = (): string => {
  return localStorage.getItem('sprintiq_theme') || 'royal-indigo';
};
