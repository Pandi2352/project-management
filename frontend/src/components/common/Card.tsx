import React from 'react';

interface CardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  isActive?: boolean;
  onClick?: () => void;
  tooltipText?: string;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  title,
  value,
  subtitle,
  isActive = false,
  onClick,
  tooltipText,
  className = '',
}) => {
  // Custom helper mapping sidebar colors to colorful backgrounds and borders (avoids generic Jira look)
  const getAccentBorderColor = (cardTitle: string, active: boolean) => {
    const titleLower = cardTitle.toLowerCase();
    if (titleLower.includes('my')) {
      return active 
        ? 'border-l-4 border-l-primary border-primary bg-primary-glow/10' 
        : 'border-l-4 border-l-primary border-slate-200/80 hover:border-primary/45 hover:bg-slate-50/30';
    }
    if (titleLower.includes('unassigned')) {
      return active 
        ? 'border-l-4 border-l-amber-500 border-amber-500 bg-amber-50/20' 
        : 'border-l-4 border-l-amber-500/80 border-slate-200/80 hover:border-amber-500/45 hover:bg-slate-50/30';
    }
    if (titleLower.includes('new')) {
      return active 
        ? 'border-l-4 border-l-emerald-500 border-emerald-500 bg-emerald-50/20' 
        : 'border-l-4 border-l-emerald-500/80 border-slate-200/80 hover:border-emerald-500/45 hover:bg-slate-50/30';
    }
    if (titleLower.includes('lost')) {
      return active 
        ? 'border-l-4 border-l-slate-400 border-slate-400 bg-slate-100/20' 
        : 'border-l-4 border-l-slate-400/80 border-slate-200/80 hover:border-slate-400/45 hover:bg-slate-50/30';
    }
    if (titleLower.includes('converted')) {
      return active 
        ? 'border-l-4 border-l-fuchsia-500 border-fuchsia-500 bg-fuchsia-50/20' 
        : 'border-l-4 border-l-fuchsia-500/80 border-slate-200/80 hover:border-fuchsia-500/45 hover:bg-slate-50/30';
    }
    // Rate or others
    return 'border-l-4 border-l-sky-400/80 border-slate-200/80 hover:bg-slate-50/30';
  };

  return (
    <div
      onClick={onClick}
      className={`relative p-4 rounded-md border transition-all duration-300 cursor-pointer select-none group bg-white/90 backdrop-blur-sm hover:scale-[1.02] active:scale-[0.99] ${getAccentBorderColor(
        title,
        isActive
      )} ${className}`}
      title={tooltipText}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider group-hover:text-slate-700">
          {title}
        </span>
        {tooltipText && (
          <span className="text-slate-400 hover:text-slate-600 text-[10px] bg-slate-100 rounded-full w-4 h-4 flex items-center justify-center font-serif cursor-help">
            i
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-slate-900 tracking-tight group-hover:text-primary transition-colors duration-200">
          {value}
        </span>
        {subtitle && (
          <span className="text-xs text-slate-500 font-semibold">
            {subtitle}
          </span>
        )}
      </div>
      
      {/* Decorative indicator showing the card is clicked/filterable */}
      {isActive && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-b-md" />
      )}
    </div>
  );
};

