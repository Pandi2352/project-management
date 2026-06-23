import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Trash2,
  AtSign,
  UserPlus,
  CalendarClock,
  Info,
  CheckCheck,
} from 'lucide-react';
import {
  useNotificationsList,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useDeleteNotification,
} from '../../hooks/useNotifications';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d ago` : new Date(iso).toLocaleDateString();
}

const typeMeta: Record<string, { icon: React.ReactNode; label: string; bg: string }> = {
  MENTION: { icon: <AtSign className="h-4 w-4 text-violet-500" />, label: 'Mention', bg: 'bg-violet-50' },
  ASSIGNMENT: { icon: <UserPlus className="h-4 w-4 text-blue-500" />, label: 'Assignment', bg: 'bg-blue-50' },
  DUE_DATE: { icon: <CalendarClock className="h-4 w-4 text-amber-500" />, label: 'Due date', bg: 'bg-amber-50' },
  SYSTEM: { icon: <Info className="h-4 w-4 text-slate-400" />, label: 'System', bg: 'bg-slate-100' },
};

type FilterKey = 'ALL' | 'UNREAD' | 'MENTION' | 'ASSIGNMENT' | 'DUE_DATE' | 'SYSTEM';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'UNREAD', label: 'Unread' },
  { key: 'MENTION', label: 'Mentions' },
  { key: 'ASSIGNMENT', label: 'Assignments' },
  { key: 'DUE_DATE', label: 'Due dates' },
  { key: 'SYSTEM', label: 'System' },
];

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: notifications = [], isLoading } = useNotificationsList();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const remove = useDeleteNotification();
  const [filter, setFilter] = useState<FilterKey>('ALL');

  const unread = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    if (filter === 'ALL') return notifications;
    if (filter === 'UNREAD') return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const handleOpen = (id: string, read: boolean, link?: string) => {
    if (!read) markRead.mutate(id);
    if (link) navigate(link);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="space-y-5 p-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-50 text-indigo-500">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Notifications</h1>
              <p className="text-sm text-slate-500">
                {unread > 0 ? `${unread} unread` : 'You’re all caught up'}
              </p>
            </div>
          </div>
          {unread > 0 && (
            <button
              onClick={() => markAll.mutate()}
              className="inline-flex items-center gap-2 self-start rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4" /> Mark all as read
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count =
              f.key === 'ALL'
                ? notifications.length
                : f.key === 'UNREAD'
                ? unread
                : notifications.filter((n) => n.type === f.key).length;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {f.label}
                <span className={`text-[10px] ${active ? 'text-indigo-400' : 'text-slate-400'}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* List */}
        <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
          {isLoading ? (
            <div className="divide-y divide-slate-100">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex animate-pulse gap-3 px-4 py-4">
                  <div className="h-8 w-8 rounded-md bg-slate-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-slate-200" />
                    <div className="h-3 w-2/3 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
              <Bell className="h-9 w-9 text-slate-300" />
              <p className="text-sm font-medium text-slate-500">No notifications here</p>
              <p className="text-xs text-slate-400">New activity will show up in real time.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((n) => {
                const meta = typeMeta[n.type] ?? typeMeta.SYSTEM;
                return (
                  <div
                    key={n.id}
                    onClick={() => handleOpen(n.id, n.read, n.link)}
                    className={`group flex cursor-pointer gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 ${
                      n.read ? '' : 'bg-indigo-50/40'
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${meta.bg}`}>
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={`truncate text-sm ${n.read ? 'font-medium text-slate-600' : 'font-bold text-slate-800'}`}>
                          {n.title}
                        </p>
                        {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />}
                        <span className="ml-auto shrink-0 text-[11px] font-medium text-slate-400">{timeAgo(n.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{n.message}</p>
                    </div>
                    <div className="flex shrink-0 items-start gap-1">
                      {!n.read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markRead.mutate(n.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-300 hover:text-indigo-600 transition-all cursor-pointer"
                          title="Mark as read"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          remove.mutate(n.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-300 hover:text-red-500 transition-all cursor-pointer"
                        title="Dismiss"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
