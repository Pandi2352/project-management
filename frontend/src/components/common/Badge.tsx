import React from 'react';

type BadgeColor = 'green' | 'amber' | 'fuchsia' | 'blue' | 'emerald' | 'slate' | 'indigo' | 'red' | 'yellow';

interface BadgeProps {
  children: React.ReactNode;
  color?: BadgeColor;
  className?: string;
  size?: 'default' | 'sm' | 'xs';
}

const colorMap: Record<BadgeColor, string> = {
  green: 'bg-green-100/80 text-green-800 border-green-200',
  amber: 'bg-amber-100/80 text-amber-800 border-amber-200',
  fuchsia: 'bg-purple-100/80 text-purple-800 border-purple-200',
  blue: 'bg-blue-100/80 text-blue-800 border-blue-200',
  emerald: 'bg-emerald-100/80 text-emerald-800 border-emerald-200',
  slate: 'bg-slate-100/80 text-slate-700 border-slate-200',
  indigo: 'bg-primary-glow/50 text-primary border-primary/35',
  red: 'bg-red-100/80 text-red-800 border-red-200',
  yellow: 'bg-yellow-100/80 text-yellow-800 border-yellow-200',
};

const sizeMap = {
  default: 'px-2 py-0.5 text-xs leading-4 font-semibold',
  sm: 'px-1.5 py-0.5 text-[10px] leading-3 font-bold',
  xs: 'px-1.5 py-0.5 text-[9px] leading-none font-extrabold uppercase tracking-wider',
};

export const Badge: React.FC<BadgeProps> = ({ children, color = 'slate', className = '', size = 'default' }) => {
  return (
    <span
      className={`inline-flex items-center border ${colorMap[color]} leading-none transition-all ${sizeMap[size]} ${className}`}
    >
      {children}
    </span>
  );
};
