import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SIDEBAR_CATEGORIES } from '../../config/navigation.config';
import { SidebarItem } from './SidebarItem';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../hooks/useSettings';

export const Sidebar: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { hasPermission } = useAuth();
  const { data: workspace } = useWorkspace();

  return (
    <aside
      className={`bg-white border-r border-slate-200 flex flex-col transition-all duration-300 select-none shrink-0 theme-transition ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* App brand/module context header */}
      <div className={`p-4 border-b border-slate-200/30 flex items-center gap-3 overflow-hidden ${isCollapsed ? 'justify-center' : ''}`}>
        {/* Module logo */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary font-extrabold text-white text-base transition-all duration-300">
          m
        </div>
        {!isCollapsed && (
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-800 tracking-tight truncate">
              {workspace?.name || 'Project Management'}
            </h2>
            <p className="text-[11px] text-slate-400 font-medium truncate">
              SprintIQ
            </p>
          </div>
        )}
      </div>

      {/* Navigation menu list */}
      <div className={`flex-1 overflow-y-auto py-1.5 px-2 ${isCollapsed ? 'space-y-1' : 'space-y-1.5'}`}>
        {SIDEBAR_CATEGORIES.map((category) => {
          // Filter items based on user permissions
          const visibleItems = category.items.filter(
            (item) => !item.permission || hasPermission(item.permission),
          );

          if (visibleItems.length === 0) return null;

          return (
            <div key={category.id} className="space-y-0.5">
              {!isCollapsed && (
                <div className="px-2.5 pt-1.5 pb-0.5 text-[9px] font-extrabold text-slate-400/60 uppercase tracking-widest select-none">
                  {category.title}
                </div>
              )}
              {visibleItems.map((item) => (
                <SidebarItem
                  key={item.id}
                  label={item.label}
                  path={item.path}
                  iconName={item.iconName}
                  iconColor={item.iconColor}
                  badge={item.badge}
                  badgeType={item.badgeType}
                  count={item.count}
                  isCollapsed={isCollapsed}
                />
              ))}
            </div>
          );
        })}
      </div>

      {/* Collapse toggle bar at bottom */}
      <div className="p-3 border-t border-slate-200/30 flex items-center justify-end">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-full hover:bg-slate-100/80 border border-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
