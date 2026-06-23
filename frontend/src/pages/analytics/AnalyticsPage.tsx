import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Activity,
  PieChart,
  Gauge,
  Bug,
  FolderKanban,
  Users,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import type { DashboardCharts } from '../../services/dashboard.service';

/* ── trigger enter animations one frame after mount ── */
function useMounted(delay = 80) {
  const [m, setM] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setM(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return m;
}

/* ── colorful gradient card shell ── */
const GlowCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent: string; // tailwind gradient classes e.g. "from-fuchsia-500 to-pink-500"
  className?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, icon, accent, className, children }) => (
  <div
    className={`relative overflow-hidden rounded-md border border-slate-200 bg-white p-5 ${className ?? ''}`}
  >
    <div className="mb-4 flex items-center gap-3">
      <div className={`flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br ${accent} text-white`}>
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

/* ── animated multi-segment donut ── */
const GRAD = {
  blue: ['#6366f1', '#3b82f6'],
  amber: ['#f59e0b', '#f97316'],
  violet: ['#a855f7', '#d946ef'],
  green: ['#10b981', '#34d399'],
};
const DonutChart: React.FC<{ data: { label: string; count: number }[] }> = ({ data }) => {
  const mounted = useMounted();
  const palette = [GRAD.blue, GRAD.amber, GRAD.violet, GRAD.green];
  const total = data.reduce((s, d) => s + d.count, 0);
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <defs>
            {palette.map((g, i) => (
              <linearGradient id={`don-${i}`} key={i} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={g[0]} />
                <stop offset="100%" stopColor={g[1]} />
              </linearGradient>
            ))}
          </defs>
          <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="14" />
          {total > 0 &&
            data.map((d, i) => {
              if (d.count === 0) return null;
              const len = (d.count / total) * C;
              const dash = mounted ? len : 0;
              const seg = (
                <circle
                  key={d.label}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={`url(#don-${i % palette.length})`}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${C}`}
                  strokeDashoffset={-offset}
                  style={{ transition: 'stroke-dasharray 1s cubic-bezier(.22,1,.36,1)', transitionDelay: `${i * 150}ms` }}
                />
              );
              offset += len;
              return seg;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-slate-800">{total}</span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tasks</span>
        </div>
      </div>
      <div className="flex-1 space-y-2.5">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span className="h-3 w-3 rounded-md" style={{ backgroundImage: `linear-gradient(135deg, ${palette[i % palette.length][0]}, ${palette[i % palette.length][1]})` }} />
              {d.label}
            </span>
            <span className="font-bold text-slate-800">
              {d.count}
              <span className="ml-1.5 font-semibold text-slate-400">{total > 0 ? Math.round((d.count / total) * 100) : 0}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── radial gauge (completion %) ── */
const RadialGauge: React.FC<{ value: number; done: number; total: number }> = ({ value, done, total }) => {
  const mounted = useMounted();
  const R = 60;
  const C = 2 * Math.PI * R;
  const arc = C * 0.75; // 270° gauge
  const filled = mounted ? (value / 100) * arc : 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 150 150" className="h-full w-full" style={{ transform: 'rotate(135deg)' }}>
          <defs>
            <linearGradient id="gauge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle cx="75" cy="75" r={R} fill="none" stroke="#f1f5f9" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${arc} ${C}`} />
          <circle
            cx="75"
            cy="75"
            r={R}
            fill="none"
            stroke="url(#gauge)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${C}`}
            style={{ transition: 'stroke-dasharray 1.4s cubic-bezier(.22,1,.36,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="bg-gradient-to-br from-emerald-500 to-cyan-500 bg-clip-text text-4xl font-extrabold text-transparent">{value}%</span>
          <span className="text-[11px] font-semibold text-slate-400">{done} / {total} done</span>
        </div>
      </div>
    </div>
  );
};

/* ── animated gradient bars ── */
const GradientBars: React.FC<{ data: { label: string; count: number }[]; grads: string[][]; empty?: string }> = ({ data, grads, empty }) => {
  const mounted = useMounted();
  const max = Math.max(1, ...data.map((d) => d.count));
  if (!data.some((d) => d.count > 0)) return <p className="py-10 text-center text-xs text-slate-400">{empty ?? 'No data yet'}</p>;
  return (
    <div className="space-y-3.5">
      {data.map((d, i) => {
        const g = grads[i % grads.length];
        return (
          <div key={d.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">{d.label}</span>
              <span className="font-bold text-slate-800">{d.count}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full"
                style={{
                  width: mounted ? `${(d.count / max) * 100}%` : '0%',
                  backgroundImage: `linear-gradient(90deg, ${g[0]}, ${g[1]})`,
                  transition: 'width 1s cubic-bezier(.22,1,.36,1)',
                  transitionDelay: `${i * 100}ms`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ── animated area / line with draw-on effect ── */
const AreaTrend: React.FC<{ data: { label: string; count: number }[] }> = ({ data }) => {
  const mounted = useMounted();
  const w = 340;
  const h = 130;
  const pad = 10;
  const max = Math.max(1, ...data.map((d) => d.count));
  const stepX = (w - pad * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = h - pad - (d.count / max) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1][0]} ${h - pad} L ${pts[0][0]} ${h - pad} Z`;
  const total = data.reduce((s, d) => s + d.count, 0);
  const pathLen = 800;

  return (
    <div>
      <div className="mb-2 text-xs text-slate-400">
        <span className="bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-2xl font-extrabold text-transparent">{total}</span> completed this week
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="lineG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#d946ef" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#areaG)" style={{ opacity: mounted ? 1 : 0, transition: 'opacity 1s ease 0.5s' }} />
        <path
          d={line}
          fill="none"
          stroke="url(#lineG)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={pathLen}
          strokeDashoffset={mounted ? 0 : pathLen}
          style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)' }}
        />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="white" stroke="#8b5cf6" strokeWidth="2" style={{ opacity: mounted ? 1 : 0, transition: `opacity .4s ease ${0.6 + i * 0.1}s` }} />
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-1 text-[10px] font-medium text-slate-400">
        {data.map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
    </div>
  );
};

/* ── hero stat tile ── */
const HeroStat: React.FC<{ label: string; value: number | string; icon: React.ReactNode; accent: string; delay: number }> = ({ label, value, icon, accent, delay }) => {
  const mounted = useMounted();
  return (
    <div
      className={`relative overflow-hidden rounded-md border border-slate-200 bg-white p-5`}
      style={{ opacity: mounted ? 1 : 0, transform: mounted ? 'translateY(0)' : 'translateY(12px)', transition: `all .6s cubic-bezier(.22,1,.36,1) ${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
          <p className={`mt-1 bg-gradient-to-br ${accent} bg-clip-text text-3xl font-extrabold text-transparent`}>{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-md bg-gradient-to-br ${accent} text-white`}>{icon}</div>
      </div>
    </div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { data, isLoading, isError, refetch } = useDashboard();

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 rounded-md bg-slate-200" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 rounded-md bg-slate-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10">
        <AlertTriangle className="h-12 w-12 text-amber-400" />
        <p className="text-lg font-semibold text-slate-700">Failed to load analytics</p>
        <button onClick={() => refetch()} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const charts: DashboardCharts = data.charts;
  const { stats } = data;
  const done = charts.tasksByStatus.find((t) => t.label === 'Done')?.count ?? 0;
  const totalTasks = charts.tasksByStatus.reduce((s, t) => s + t.count, 0);
  const completionPct = totalTasks > 0 ? Math.round((done / totalTasks) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-slate-50/60 to-transparent">
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Analytics</h1>
            <p className="text-sm text-slate-500">Deep insights across your workspace</p>
          </div>
        </div>

        {/* Hero stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <HeroStat label="Total Tasks" value={stats.totalTasks} icon={<Activity className="h-5 w-5" />} accent="from-indigo-500 to-blue-600" delay={0} />
          <HeroStat label="Completion" value={`${completionPct}%`} icon={<Gauge className="h-5 w-5" />} accent="from-emerald-500 to-teal-600" delay={80} />
          <HeroStat label="Open Bugs" value={stats.openBugs} icon={<Bug className="h-5 w-5" />} accent="from-rose-500 to-red-600" delay={160} />
          <HeroStat label="Active Members" value={stats.activeMembers} icon={<Users className="h-5 w-5" />} accent="from-fuchsia-500 to-purple-600" delay={240} />
        </div>

        {/* Charts grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <GlowCard title="Task Distribution" subtitle="Across workflow stages" icon={<PieChart className="h-4 w-4" />} accent="from-blue-500 to-indigo-600">
            <DonutChart data={charts.tasksByStatus} />
          </GlowCard>

          <GlowCard title="Completion Rate" subtitle="Done vs. remaining" icon={<Gauge className="h-4 w-4" />} accent="from-emerald-500 to-cyan-600">
            <RadialGauge value={completionPct} done={done} total={totalTasks} />
          </GlowCard>

          <GlowCard title="Weekly Throughput" subtitle="Tasks completed over 7 days" icon={<TrendingUp className="h-4 w-4" />} accent="from-violet-500 to-fuchsia-600">
            <AreaTrend data={charts.weeklyCompletion} />
          </GlowCard>

          <GlowCard title="Bugs by Severity" subtitle="Defects by impact level" icon={<Bug className="h-4 w-4" />} accent="from-rose-500 to-red-600">
            <GradientBars
              data={charts.bugsBySeverity}
              grads={[['#dc2626', '#f87171'], ['#ea580c', '#fb923c'], ['#d97706', '#fbbf24'], ['#65a30d', '#a3e635']]}
              empty="No bugs logged"
            />
          </GlowCard>

          <GlowCard title="Projects by Status" subtitle="Portfolio breakdown" icon={<FolderKanban className="h-4 w-4" />} accent="from-cyan-500 to-blue-600">
            <GradientBars
              data={charts.projectsByStatus}
              grads={[['#0891b2', '#22d3ee'], ['#2563eb', '#60a5fa'], ['#7c3aed', '#a78bfa'], ['#c026d3', '#e879f9'], ['#059669', '#34d399'], ['#64748b', '#94a3b8']]}
              empty="No projects yet"
            />
          </GlowCard>

          <GlowCard title="Team Workload" subtitle="Open tasks per assignee" icon={<Users className="h-4 w-4" />} accent="from-amber-500 to-orange-600">
            <GradientBars
              data={charts.workload.map((w) => ({ label: w.name, count: w.count }))}
              grads={[['#f59e0b', '#fbbf24'], ['#f97316', '#fb923c'], ['#ec4899', '#f9a8d4'], ['#8b5cf6', '#c4b5fd'], ['#06b6d4', '#67e8f9'], ['#10b981', '#6ee7b7']]}
              empty="No assigned tasks"
            />
          </GlowCard>
        </div>
      </div>
    </div>
  );
};
