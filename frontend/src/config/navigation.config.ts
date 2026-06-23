export interface SidebarItemConfig {
  id: string;
  label: string;
  path: string;
  iconName: string; // Map to Lucide icon name
  iconColor: string; // Tailwind's text color class, e.g. text-indigo-500
  badge?: string;
  badgeType?: 'warning' | 'info' | 'success';
  count?: number;
  permission?: string; // if set, item only shows when the user has this permission
}

export interface SidebarCategory {
  id: string;
  title: string;
  items: SidebarItemConfig[];
}

export const SIDEBAR_CATEGORIES: SidebarCategory[] = [
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/dashboard', iconName: 'LayoutDashboard', iconColor: 'text-indigo-500' },
      { id: 'analytics', label: 'Analytics', path: '/analytics', iconName: 'BarChart3', iconColor: 'text-fuchsia-500' },
      { id: 'projects', label: 'Projects', path: '/projects', iconName: 'Database', iconColor: 'text-emerald-500' },
      { id: 'filters', label: 'Search', path: '/filters', iconName: 'Filter', iconColor: 'text-cyan-500' },
      { id: 'teams', label: 'Teams', path: '/teams', iconName: 'UserCheck', iconColor: 'text-cyan-500' },
    ],
  },
  {
    id: 'culture',
    title: 'Culture',
    items: [
      { id: 'kudos', label: 'Kudos', path: '/kudos', iconName: 'Heart', iconColor: 'text-rose-500' },
    ],
  },
  {
    id: 'admin',
    title: 'Administration',
    items: [
      { id: 'users', label: 'Users', path: '/users', iconName: 'Users', iconColor: 'text-blue-500', permission: 'user:read' },
      { id: 'roles', label: 'Roles', path: '/roles', iconName: 'Shield', iconColor: 'text-purple-500', permission: 'role:read' },
    ],
  },
  {
    id: 'system',
    title: 'System',
    items: [
      { id: 'tech-talk', label: 'Tech Talk', path: '/tech-talk', iconName: 'MessageCircleCode', iconColor: 'text-rose-500' },
      { id: 'notifications', label: 'Notifications', path: '/notifications', iconName: 'Bell', iconColor: 'text-red-500' },
      { id: 'help', label: 'Help', path: '/help', iconName: 'HelpCircle', iconColor: 'text-sky-500' },
      { id: 'settings', label: 'Settings', path: '/settings', iconName: 'Settings', iconColor: 'text-slate-500' },
    ],
  },
];
