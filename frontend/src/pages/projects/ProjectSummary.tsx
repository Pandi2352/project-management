import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText, CheckCircle2, Loader, AlertTriangle, CalendarClock, Gauge,
  PieChart, Flag, Bug as BugIcon, Users, Layers, DollarSign,
} from 'lucide-react';
import type { Task } from '../../types/tracking';
import type { Bug } from '../../types/tracking';
import type { Sprint } from '../../types/backlog';
import type { Project } from '../../types/projects';

interface ProjectSummaryProps {
  tasks: Task[];
  bugs: Bug[];
  sprints: Sprint[];
  project: Project;
}

const DAY = 24 * 60 * 60 * 1000;

function useMounted(delay = 60) {
  const [m, setM] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setM(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return m;
}

/* ── reusable colorful chart cards ── */
const Card: React.FC<{ title: string; subtitle?: string; icon: React.ReactNode; accent: string; children: React.ReactNode; className?: string }> = ({
  title, subtitle, icon, accent, children, className,
}) => (
  <div className={`bg-white border border-slate-200 rounded-md p-5 ${className ?? ''}`}>
    <div className="mb-4 flex items-center gap-2.5">
      <div className={`flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br ${accent} text-white`}>{icon}</div>
      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

const GRADS = [['#6366f1', '#3b82f6'], ['#f59e0b', '#f97316'], ['#a855f7', '#d946ef'], ['#10b981', '#34d399']];
const Donut: React.FC<{ data: { label: string; count: number }[] }> = ({ data }) => {
  const mounted = useMounted();
  const total = data.reduce((s, d) => s + d.count, 0);
  const R = 52; const C = 2 * Math.PI * R; let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
          <defs>
            {GRADS.map((g, i) => (
              <linearGradient id={`ps-don-${i}`} key={i} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={g[0]} /><stop offset="100%" stopColor={g[1]} />
              </linearGradient>
            ))}
          </defs>
          <circle cx="65" cy="65" r={R} fill="none" stroke="#f1f5f9" strokeWidth="13" />
          {total > 0 && data.map((d, i) => {
            if (!d.count) return null;
            const len = (d.count / total) * C;
            const seg = (
              <circle key={i} cx="65" cy="65" r={R} fill="none" stroke={`url(#ps-don-${i})`} strokeWidth="13"
                strokeLinecap="round" strokeDasharray={`${mounted ? len : 0} ${C}`} strokeDashoffset={-offset}
                style={{ transition: 'stroke-dasharray .9s cubic-bezier(.22,1,.36,1)', transitionDelay: `${i * 120}ms` }} />
            );
            offset += len; return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-800">{total}</span>
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Tasks</span>
        </div>
      </div>
      <div className="flex-1 space-y-2">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600 font-medium">
              <span className="h-3 w-3 rounded" style={{ backgroundImage: `linear-gradient(135deg, ${GRADS[i][0]}, ${GRADS[i][1]})` }} />
              {d.label}
            </span>
            <span className="font-bold text-slate-800">{d.count}<span className="ml-1.5 font-semibold text-slate-400">{total ? Math.round((d.count / total) * 100) : 0}%</span></span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Gauge270: React.FC<{ value: number }> = ({ value }) => {
  const mounted = useMounted();
  const R = 56; const C = 2 * Math.PI * R; const arc = C * 0.75;
  const filled = mounted ? (value / 100) * arc : 0;
  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 140 140" className="h-full w-full" style={{ transform: 'rotate(135deg)' }}>
          <defs><linearGradient id="ps-gauge" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#06b6d4" /></linearGradient></defs>
          <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${arc} ${C}`} />
          <circle cx="70" cy="70" r={R} fill="none" stroke="url(#ps-gauge)" strokeWidth="13" strokeLinecap="round"
            strokeDasharray={`${filled} ${C}`} style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(.22,1,.36,1)' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="bg-gradient-to-br from-emerald-500 to-cyan-500 bg-clip-text text-3xl font-extrabold text-transparent">{value}%</span>
          <span className="text-[10px] font-semibold text-slate-400">Complete</span>
        </div>
      </div>
    </div>
  );
};

const Bars: React.FC<{ data: { label: string; count: number }[]; grads: string[][]; empty: string }> = ({ data, grads, empty }) => {
  const mounted = useMounted();
  const max = Math.max(1, ...data.map((d) => d.count));
  if (!data.some((d) => d.count > 0)) return <p className="py-8 text-center text-xs text-slate-400">{empty}</p>;
  return (
    <div className="space-y-3">
      {data.map((d, i) => {
        const g = grads[i % grads.length];
        return (
          <div key={d.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 truncate">{d.label}</span>
              <span className="font-bold text-slate-800">{d.count}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: mounted ? `${(d.count / max) * 100}%` : '0%', backgroundImage: `linear-gradient(90deg, ${g[0]}, ${g[1]})`, transition: 'width .9s cubic-bezier(.22,1,.36,1)', transitionDelay: `${i * 80}ms` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const KPI: React.FC<{ label: string; value: string | number; icon: React.ReactNode; accent: string }> = ({ label, value, icon, accent }) => (
  <div className={`relative overflow-hidden rounded-md bg-gradient-to-br ${accent} p-4 text-white`}>
    <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/15 blur-lg" />
    <div className="relative flex items-center justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">{label}</p>
        <p className="mt-1 text-2xl font-extrabold">{value}</p>
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/20">{icon}</div>
    </div>
  </div>
);

export const ProjectSummary: React.FC<ProjectSummaryProps> = ({ tasks, bugs, sprints, project }) => {
  const m = useMemo(() => {
    const total = tasks.length;
    const by = (s: string) => tasks.filter((t) => t.status === s).length;
    const completed = by('DONE');
    const progress = total ? Math.round((completed / total) * 100) : 0;
    const now = Date.now();
    const overdue = tasks.filter((t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate).getTime() < now).length;
    const dueSoon = tasks.filter((t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate).getTime() >= now && new Date(t.dueDate).getTime() <= now + 7 * DAY).length;
    const openBugs = bugs.filter((b) => b.status !== 'CLOSED' && b.status !== 'RESOLVED').length;

    const status = [
      { label: 'To Do', count: by('TODO') },
      { label: 'In Progress', count: by('IN_PROGRESS') },
      { label: 'In Review', count: by('IN_REVIEW') },
      { label: 'Done', count: completed },
    ];
    // donut order matches GRADS: indigo, amber, fuchsia, emerald → map status accordingly
    const donut = [
      { label: 'In Progress', count: by('IN_PROGRESS') },
      { label: 'In Review', count: by('IN_REVIEW') },
      { label: 'To Do', count: by('TODO') },
      { label: 'Done', count: completed },
    ];

    const priority = [
      { label: 'High', count: tasks.filter((t) => t.priority === 'HIGH').length },
      { label: 'Medium', count: tasks.filter((t) => t.priority === 'MEDIUM').length },
      { label: 'Low', count: tasks.filter((t) => t.priority === 'LOW').length },
    ];

    const severity = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => ({
      label: s.charAt(0) + s.slice(1).toLowerCase(),
      count: bugs.filter((b) => b.severity === s).length,
    }));

    // workload: open tasks per assignee
    const wl = new Map<string, number>();
    tasks.filter((t) => t.status !== 'DONE' && t.assigneeId).forEach((t) => {
      const name = (t.assigneeId as any)?.name ?? 'Unknown';
      wl.set(name, (wl.get(name) ?? 0) + 1);
    });
    const workload = [...wl.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 6);

    // subtasks
    let subTotal = 0, subDone = 0;
    tasks.forEach((t) => (t.subtasks ?? []).forEach((s) => { subTotal++; if (s.status === 'DONE' || s.completed) subDone++; }));

    // sprint progress (active + planned)
    const sprintRows = sprints
      .filter((s) => s.status !== 'COMPLETED')
      .map((s) => {
        const st = tasks.filter((t) => t.sprintId === s.id);
        const done = st.filter((t) => t.status === 'DONE').length;
        return { name: s.name, status: s.status, total: st.length, done, pct: st.length ? Math.round((done / st.length) * 100) : 0 };
      });

    return { total, completed, progress, overdue, dueSoon, openBugs, status, donut, priority, severity, workload, subTotal, subDone, sprintRows, inProgress: by('IN_PROGRESS') };
  }, [tasks, bugs, sprints]);

  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(project.budget);

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KPI label="Total" value={m.total} icon={<FileText className="h-4 w-4" />} accent="from-blue-500 to-indigo-600" />
        <KPI label="Completed" value={m.completed} icon={<CheckCircle2 className="h-4 w-4" />} accent="from-emerald-500 to-teal-600" />
        <KPI label="In Progress" value={m.inProgress} icon={<Loader className="h-4 w-4" />} accent="from-amber-500 to-orange-600" />
        <KPI label="Open Bugs" value={m.openBugs} icon={<BugIcon className="h-4 w-4" />} accent="from-rose-500 to-red-600" />
        <KPI label="Overdue" value={m.overdue} icon={<AlertTriangle className="h-4 w-4" />} accent="from-fuchsia-500 to-purple-600" />
        <KPI label="Budget" value={money} icon={<DollarSign className="h-4 w-4" />} accent="from-cyan-500 to-blue-600" />
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Task Distribution" subtitle="Across workflow stages" icon={<PieChart className="h-4 w-4" />} accent="from-indigo-500 to-blue-600">
          {m.total === 0 ? <p className="py-10 text-center text-xs text-slate-400">No tasks yet</p> : <Donut data={m.donut} />}
        </Card>

        <Card title="Completion Rate" subtitle="Done vs. remaining" icon={<Gauge className="h-4 w-4" />} accent="from-emerald-500 to-cyan-600">
          <Gauge270 value={m.progress} />
        </Card>

        <Card title="Priority Breakdown" subtitle="Tasks by priority" icon={<Flag className="h-4 w-4" />} accent="from-amber-500 to-orange-600">
          <Bars data={m.priority} grads={[['#dc2626', '#f87171'], ['#f59e0b', '#fbbf24'], ['#64748b', '#94a3b8']]} empty="No tasks" />
        </Card>

        <Card title="Bugs by Severity" subtitle="Defect impact levels" icon={<BugIcon className="h-4 w-4" />} accent="from-rose-500 to-red-600">
          <Bars data={m.severity} grads={[['#dc2626', '#f87171'], ['#ea580c', '#fb923c'], ['#d97706', '#fbbf24'], ['#65a30d', '#a3e635']]} empty="No bugs logged" />
        </Card>

        <Card title="Team Workload" subtitle="Open tasks per assignee" icon={<Users className="h-4 w-4" />} accent="from-violet-500 to-fuchsia-600">
          <Bars data={m.workload} grads={[['#8b5cf6', '#c4b5fd'], ['#06b6d4', '#67e8f9'], ['#f59e0b', '#fbbf24'], ['#ec4899', '#f9a8d4'], ['#10b981', '#6ee7b7'], ['#6366f1', '#a5b4fc']]} empty="No assigned tasks" />
        </Card>

        <Card title="Sprint Progress" subtitle="Active & planned sprints" icon={<Layers className="h-4 w-4" />} accent="from-cyan-500 to-blue-600">
          {m.sprintRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No active sprints</p>
          ) : (
            <div className="space-y-3">
              {m.sprintRows.map((s) => (
                <div key={s.name}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 truncate flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${s.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {s.name}
                    </span>
                    <span className="font-bold text-slate-800">{s.done}/{s.total}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-700" style={{ width: `${s.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom mini-metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-slate-200 bg-white p-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-amber-50 text-amber-500"><CalendarClock className="h-4 w-4" /></div>
          <div><div className="text-lg font-extrabold text-slate-800">{m.dueSoon}</div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Due in 7 days</div></div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-red-50 text-red-500"><AlertTriangle className="h-4 w-4" /></div>
          <div><div className="text-lg font-extrabold text-slate-800">{m.overdue}</div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overdue</div></div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-50 text-indigo-500"><Layers className="h-4 w-4" /></div>
          <div><div className="text-lg font-extrabold text-slate-800">{m.subDone}/{m.subTotal}</div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Subtasks done</div></div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-500"><CheckCircle2 className="h-4 w-4" /></div>
          <div><div className="text-lg font-extrabold text-slate-800">{m.progress}%</div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Completion</div></div>
        </div>
      </div>
    </div>
  );
};
