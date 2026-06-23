import React from 'react';
import type { DashboardCharts as DashboardChartsData } from '../../services/dashboard.service';

/* ── Card shell (rounded-md, no shadow) ── */
const ChartCard: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode }> = ({
  title, subtitle, right, children,
}) => (
  <div className="rounded-md border border-slate-200 bg-white p-5">
    <div className="mb-4 flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
    {children}
  </div>
);

/* ── Donut chart ── */
const DonutChart: React.FC<{ data: { label: string; count: number }[]; colors: string[] }> = ({ data, colors }) => {
  const total = data.reduce((s, d) => s + d.count, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
          {total > 0 && data.map((d, i) => {
            if (d.count === 0) return null;
            const len = (d.count / total) * circumference;
            const seg = (
              <circle
                key={d.label}
                cx="70" cy="70" r={radius}
                fill="none"
                stroke={colors[i % colors.length]}
                strokeWidth="16"
                strokeDasharray={`${len} ${circumference - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-800">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total</span>
        </div>
      </div>
      <div className="flex-1 space-y-2">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colors[i % colors.length] }} />
              {d.label}
            </span>
            <span className="font-bold text-slate-800">
              {d.count}
              <span className="ml-1 font-medium text-slate-400">
                {total > 0 ? `${Math.round((d.count / total) * 100)}%` : '0%'}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Horizontal bars ── */
const BarList: React.FC<{ data: { label: string; count: number }[]; color: string; empty?: string }> = ({ data, color, empty }) => {
  const max = Math.max(1, ...data.map((d) => d.count));
  const nonEmpty = data.some((d) => d.count > 0);
  if (!nonEmpty) return <p className="py-8 text-center text-xs text-slate-400">{empty ?? 'No data yet'}</p>;
  return (
    <div className="space-y-3">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 truncate">{d.label}</span>
            <span className="font-bold text-slate-800">{d.count}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(d.count / max) * 100}%`, backgroundColor: color }} />
          </div>
        </div>
      ))}
    </div>
  );
};

/* ── Area / line chart ── */
const AreaChart: React.FC<{ data: { label: string; count: number }[]; color: string }> = ({ data, color }) => {
  const w = 320;
  const h = 120;
  const pad = 8;
  const max = Math.max(1, ...data.map((d) => d.count));
  const stepX = (w - pad * 2) / Math.max(1, data.length - 1);
  const pts = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = h - pad - (d.count / max) * (h - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1][0]} ${h - pad} L ${pts[0][0]} ${h - pad} Z`;
  const totalDone = data.reduce((s, d) => s + d.count, 0);

  return (
    <div>
      <div className="mb-2 text-xs text-slate-400">
        <span className="text-lg font-extrabold text-slate-800">{totalDone}</span> tasks completed this week
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#areaFill)" />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="3" fill="white" stroke={color} strokeWidth="2" />
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-1 text-[10px] font-medium text-slate-400">
        {data.map((d, i) => <span key={i}>{d.label}</span>)}
      </div>
    </div>
  );
};

/* ── Analytics grid ── */
export const DashboardCharts: React.FC<{ charts: DashboardChartsData }> = ({ charts }) => {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title="Task Distribution" subtitle="Tasks across workflow stages">
        <DonutChart
          data={charts.tasksByStatus}
          colors={['#3b82f6', '#f59e0b', '#a855f7', '#10b981']}
        />
      </ChartCard>

      <ChartCard title="Weekly Throughput" subtitle="Tasks completed over the last 7 days">
        <AreaChart data={charts.weeklyCompletion} color="#6366f1" />
      </ChartCard>

      <ChartCard title="Bugs by Severity" subtitle="Open + resolved defects by impact">
        <BarList data={charts.bugsBySeverity} color="#ef4444" empty="No bugs logged" />
      </ChartCard>

      <ChartCard title="Projects by Status" subtitle="Portfolio breakdown">
        <BarList data={charts.projectsByStatus} color="#6366f1" empty="No projects yet" />
      </ChartCard>

      <ChartCard title="Team Workload" subtitle="Open tasks per assignee (top 6)" right={undefined}>
        <BarList data={charts.workload.map((w) => ({ label: w.name, count: w.count }))} color="#0ea5e9" empty="No assigned tasks" />
      </ChartCard>

      <ChartCard title="Completion Rate" subtitle="Done vs. remaining tasks">
        {(() => {
          const done = charts.tasksByStatus.find((t) => t.label === 'Done')?.count ?? 0;
          const total = charts.tasksByStatus.reduce((s, t) => s + t.count, 0);
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          return (
            <div className="flex h-full flex-col justify-center">
              <div className="flex items-end justify-between">
                <span className="text-4xl font-extrabold text-slate-800">{pct}%</span>
                <span className="text-xs font-semibold text-slate-400">{done} / {total} done</span>
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })()}
      </ChartCard>
    </div>
  );
};
