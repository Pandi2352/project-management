import React from 'react';
import { NavLink } from 'react-router-dom';
import * as LucideIcons from 'lucide-react';

interface SidebarItemProps {
  label: string;
  path: string;
  iconName: string;
  iconColor?: string;
  badge?: string;
  badgeType?: 'warning' | 'info' | 'success';
  count?: number;
  onClick?: () => void;
  isCollapsed?: boolean;
}

export const SidebarItem: React.FC<SidebarItemProps> = ({
  label,
  path,
  iconName,
  iconColor = 'text-slate-400',
  badge,
  badgeType = 'info',
  count,
  onClick,
  isCollapsed = false,
}) => {
  // Dynamically resolve Lucide Icon. Fallback to HelpCircle if not found.
  const IconComponent = (LucideIcons as any)[iconName] || LucideIcons.HelpCircle;

  // Custom helper mapping sidebar colors to colorful backgrounds and borders (avoids generic Jira look)
  const getIconContainerStyles = (colorClass: string, active: boolean) => {
    switch (colorClass) {
      case 'text-indigo-500':
        return active 
          ? 'bg-indigo-100/80 border border-indigo-200/50 text-indigo-600'
          : 'bg-indigo-50/40 border border-indigo-100/20 text-indigo-500/85 group-hover:bg-indigo-100/70 group-hover:text-indigo-600';
      case 'text-emerald-500':
        return active 
          ? 'bg-emerald-100/80 border border-emerald-200/50 text-emerald-600'
          : 'bg-emerald-50/40 border border-emerald-100/20 text-emerald-500/85 group-hover:bg-emerald-100/70 group-hover:text-emerald-600';
      case 'text-teal-500':
        return active 
          ? 'bg-teal-100/80 border border-teal-200/50 text-teal-600'
          : 'bg-teal-50/40 border border-teal-100/20 text-teal-500/85 group-hover:bg-teal-100/70 group-hover:text-teal-600';
      case 'text-blue-500':
        return active 
          ? 'bg-blue-100/80 border border-blue-200/50 text-blue-600'
          : 'bg-blue-50/40 border border-blue-100/20 text-blue-500/85 group-hover:bg-blue-100/70 group-hover:text-blue-600';
      case 'text-orange-500':
        return active 
          ? 'bg-orange-100/80 border border-orange-200/50 text-orange-600'
          : 'bg-orange-50/40 border border-orange-100/20 text-orange-500/85 group-hover:bg-orange-100/70 group-hover:text-orange-600';
      case 'text-fuchsia-500':
        return active 
          ? 'bg-fuchsia-100/80 border border-fuchsia-200/50 text-fuchsia-600'
          : 'bg-fuchsia-50/40 border border-fuchsia-100/20 text-fuchsia-500/85 group-hover:bg-fuchsia-100/70 group-hover:text-fuchsia-600';
      case 'text-purple-500':
        return active 
          ? 'bg-purple-100/80 border border-purple-200/50 text-purple-600'
          : 'bg-purple-50/40 border border-purple-100/20 text-purple-500/85 group-hover:bg-purple-100/70 group-hover:text-purple-600';
      case 'text-red-500':
        return active 
          ? 'bg-red-100/80 border border-red-200/50 text-red-600'
          : 'bg-red-50/40 border border-red-100/20 text-red-500/85 group-hover:bg-red-100/70 group-hover:text-red-600';
      case 'text-sky-500':
        return active 
          ? 'bg-sky-100/80 border border-sky-200/50 text-sky-600'
          : 'bg-sky-50/40 border border-sky-100/20 text-sky-500/85 group-hover:bg-sky-100/70 group-hover:text-sky-600';
      case 'text-cyan-500':
        return active 
          ? 'bg-cyan-100/80 border border-cyan-200/50 text-cyan-600'
          : 'bg-cyan-50/40 border border-cyan-100/20 text-cyan-500/85 group-hover:bg-cyan-100/70 group-hover:text-cyan-600';
      case 'text-rose-500':
        return active 
          ? 'bg-rose-100/80 border border-rose-200/50 text-rose-600'
          : 'bg-rose-50/40 border border-rose-100/20 text-rose-500/85 group-hover:bg-rose-100/70 group-hover:text-rose-600';
      default:
        return active 
          ? 'bg-slate-100/80 border border-slate-200/50 text-slate-700'
          : 'bg-slate-50/40 border border-slate-100/20 text-slate-500/85 group-hover:bg-slate-100/70 group-hover:text-slate-700';
    }
  };

  const getBadgeColors = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-amber-50 text-amber-800 border-amber-200/60';
      case 'success':
        return 'bg-green-50 text-green-800 border-green-200/60';
      default:
        return 'bg-blue-50 text-blue-800 border-blue-200/60';
    }
  };

  return (
    <NavLink
      to={path}
      onClick={onClick}
      className={({ isActive }) =>
        `group w-full flex items-center px-2 py-[3px] text-xs font-semibold rounded-md transition-all relative cursor-pointer hover:translate-x-1 duration-200 ${
          isActive
            ? 'bg-slate-100/85 text-slate-900 font-bold border border-slate-200/40'
            : 'text-slate-600 hover:bg-slate-100/45 hover:text-slate-900 border border-transparent'
        } ${isCollapsed ? 'justify-center py-[3px] hover:translate-x-0' : 'justify-between'}`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center space-x-2 min-w-0">
            {/* Colorful custom wrapper container around Lucide Icon */}
            <div className={`h-6 w-6 rounded-md flex items-center justify-center border transition-all duration-300 ${getIconContainerStyles(iconColor, isActive)}`}>
              <IconComponent
                className={`h-3.5 w-3.5 shrink-0 transition-all duration-200 ${
                  isActive ? 'scale-105 stroke-[2.5px]' : 'opacity-85 group-hover:scale-105'
                }`}
              />
            </div>
            {!isCollapsed && (
              <span className="truncate text-slate-700 font-semibold group-hover:text-slate-900 transition-colors">
                {label}
              </span>
            )}
          </div>

          {!isCollapsed && (
            <div className="flex items-center space-x-1.5 shrink-0">
              {/* Notification Count Badge */}
              {count !== undefined && count > 0 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary text-white select-none">
                  {count}
                </span>
              )}

              {/* Text Badges like 'Coming soon' */}
              {badge && (
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold border tracking-wider uppercase select-none ${getBadgeColors(
                    badgeType
                  )}`}
                >
                  {badge}
                </span>
              )}
            </div>
          )}


          
          {/* Collapsed Tooltip helper */}
          {isCollapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-slate-950 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none whitespace-nowrap z-50">
              {label} {badge ? `(${badge})` : ''}
            </div>
          )}
        </>
      )}
    </NavLink>
  );
};
