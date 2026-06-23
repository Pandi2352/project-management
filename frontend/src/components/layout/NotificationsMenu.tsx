import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Trash2, AtSign, UserPlus, CalendarClock, Info } from 'lucide-react';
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

const typeIcon: Record<string, React.ReactNode> = {
  MENTION: <AtSign className="h-3.5 w-3.5 text-violet-500" />,
  ASSIGNMENT: <UserPlus className="h-3.5 w-3.5 text-blue-500" />,
  DUE_DATE: <CalendarClock className="h-3.5 w-3.5 text-amber-500" />,
  SYSTEM: <Info className="h-3.5 w-3.5 text-slate-400" />,
};

export const NotificationsMenu: React.FC = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { data: notifications = [] } = useNotificationsList();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const remove = useDeleteNotification();

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleOpen = (id: string, read: boolean, link?: string) => {
    if (!read) markRead.mutate(id);
    setOpen(false);
    if (link) navigate(link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-1.5 rounded-md hover:bg-slate-100/85 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
        title="Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-1 text-[8px] font-bold text-white ring-1 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-md border border-slate-200 bg-white z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
            <span className="text-sm font-bold text-slate-800">
              Notifications {unread > 0 && <span className="text-slate-400 font-medium">({unread})</span>}
            </span>
            {unread > 0 && (
              <button
                onClick={() => markAll.mutate()}
                className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                <Check className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <Bell className="h-7 w-7 text-slate-300" />
                <p className="text-xs text-slate-400">You're all caught up</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`group flex gap-2.5 border-b border-slate-50 px-3 py-2.5 cursor-pointer transition-colors hover:bg-slate-50 ${
                    n.read ? '' : 'bg-indigo-50/40'
                  }`}
                  onClick={() => handleOpen(n.id, n.read, n.link)}
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100">
                    {typeIcon[n.type] ?? typeIcon.SYSTEM}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`truncate text-xs ${n.read ? 'font-medium text-slate-600' : 'font-bold text-slate-800'}`}>
                        {n.title}
                      </p>
                      {!n.read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{n.message}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      remove.mutate(n.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 self-start p-1 rounded text-slate-300 hover:text-red-500 transition-all cursor-pointer"
                    title="Dismiss"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
