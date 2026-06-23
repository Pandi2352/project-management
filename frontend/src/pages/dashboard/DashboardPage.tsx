import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  ListTodo,
  Bug,
  Users,
  TrendingUp,
  Clock,
  ArrowRight,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Target,
  Activity,
  RefreshCw,
  Calendar,
  ChevronRight,
  Flame,
  CircleDot,
  Timer,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDashboard } from '../../hooks/useDashboard';
import { DashboardCharts } from './DashboardCharts';
import type {
  DashboardTask,
  DashboardBug,
  DashboardSprint,
  DashboardActivity,
  DashboardProject,
} from '../../services/dashboard.service';

/* ─── helpers ──────────────────────────────────────────────────────────── */

function formatDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

function formatCurrency(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

const STATUS_COLORS: Record<string, string> = {
  TODO: 'bg-blue-100 text-blue-700 border-blue-200',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 border-amber-200',
  IN_REVIEW: 'bg-purple-100 text-purple-700 border-purple-200',
  DONE: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  OPEN: 'bg-red-100 text-red-700 border-red-200',
  RESOLVED: 'bg-teal-100 text-teal-700 border-teal-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
  BACKLOG: 'bg-slate-100 text-slate-600 border-slate-200',
  CANCELLED: 'bg-gray-100 text-gray-500 border-gray-200',
};

const PRIORITY_ICONS: Record<string, React.ReactNode> = {
  HIGH: <Flame className="h-3.5 w-3.5 text-red-500" />,
  MEDIUM: <CircleDot className="h-3.5 w-3.5 text-amber-500" />,
  LOW: <CircleDot className="h-3.5 w-3.5 text-blue-400" />,
};

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: 'bg-red-500 text-white',
  HIGH: 'bg-red-100 text-red-700',
  MEDIUM: 'bg-amber-100 text-amber-700',
  LOW: 'bg-blue-100 text-blue-700',
};

/* ─── sub-components ───────────────────────────────────────────────────── */

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: string;
  gradient: string;
  delay?: number;
}

function StatCard({ label, value, icon, trend, gradient, delay = 0 }: StatCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-md p-5 text-white transition-all duration-500 hover:scale-[1.03] cursor-default ${gradient}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Background decoration */}
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-6 h-20 w-20 rounded-full bg-white/5" />

      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/70">{label}</p>
          <p className="mt-1.5 text-3xl font-extrabold tracking-tight">{value}</p>
          {trend && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-white/80">
              <TrendingUp className="h-3 w-3" />
              {trend}
            </p>
          )}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
          {icon}
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, onClick }: { task: DashboardTask; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-lg border border-slate-100 bg-white px-4 py-3 text-left transition-all hover:border-indigo-200 hover:bg-indigo-50/30 cursor-pointer"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {PRIORITY_ICONS[task.priority] || PRIORITY_ICONS.MEDIUM}
          <span className="truncate text-sm font-semibold text-slate-800 group-hover:text-indigo-700">
            {task.title}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
          {task.key && <span className="font-mono font-medium text-slate-500">{task.key}</span>}
          {task.dueDate && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(task.dueDate)}
            </span>
          )}
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_COLORS[task.status] || STATUS_COLORS.TODO}`}
      >
        {task.status.replace(/_/g, ' ')}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400" />
    </button>
  );
}

function BugRow({ bug }: { bug: DashboardBug }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-white px-4 py-3 transition-all hover:border-red-200 hover:bg-red-50/20">
      <Bug className="h-4 w-4 shrink-0 text-red-400" />
      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-slate-800">{bug.title}</p>
        <p className="text-xs text-slate-400">{timeAgo(bug.updatedAt || bug.createdAt)}</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${SEVERITY_COLORS[bug.severity] || SEVERITY_COLORS.MEDIUM}`}
      >
        {bug.severity}
      </span>
      <span
        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_COLORS[bug.status] || STATUS_COLORS.OPEN}`}
      >
        {bug.status}
      </span>
    </div>
  );
}

function SprintCard({ data }: { data: DashboardSprint }) {
  const pct =
    data.totalTasks > 0
      ? Math.round((data.completedTasks / data.totalTasks) * 100)
      : 0;

  const daysLeft = data.sprint.endDate
    ? Math.max(0, Math.ceil((new Date(data.sprint.endDate).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="rounded-md border border-slate-200/80 bg-white p-5 transition-all hover:border-indigo-200">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 truncate">{data.sprint.name}</p>
          <p className="mt-0.5 text-xs text-slate-400">{data.projectName}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {daysLeft !== null && (
            <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${daysLeft <= 3 ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
              <Timer className="h-3 w-3" />
              {daysLeft}d left
            </span>
          )}
        </div>
      </div>

      {data.sprint.goal && (
        <p className="mt-2 text-xs text-slate-500 line-clamp-2">{data.sprint.goal}</p>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-600">Progress</span>
          <span className="font-bold text-slate-800">{pct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${pct >= 80 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : pct >= 50 ? 'bg-gradient-to-r from-blue-400 to-indigo-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
          <span>{data.completedTasks} of {data.totalTasks} tasks</span>
          {data.sprint.startDate && (
            <span>{formatDate(data.sprint.startDate)} — {formatDate(data.sprint.endDate)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ item }: { item: DashboardActivity }) {
  const isTask = item.type.startsWith('TASK');
  return (
    <div className="flex gap-3 py-2.5">
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isTask ? 'bg-indigo-50 text-indigo-500' : 'bg-red-50 text-red-500'}`}>
        {isTask ? <ListTodo className="h-3.5 w-3.5" /> : <Bug className="h-3.5 w-3.5" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-slate-700">{item.title}</p>
        <p className="text-xs text-slate-400">
          {item.description}
          {item.projectName && (
            <> · <span className="font-medium text-slate-500">{item.projectName}</span></>
          )}
        </p>
      </div>
      <span className="shrink-0 text-[11px] font-medium text-slate-400">{timeAgo(item.createdAt)}</span>
    </div>
  );
}

function ProjectRow({ project, onClick }: { project: DashboardProject; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all hover:bg-slate-50 cursor-pointer"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-xs font-bold text-white">
        {project.key.split('-')[1] || '#'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-semibold text-slate-800 group-hover:text-indigo-600">{project.name}</p>
        <p className="text-xs text-slate-400">{project.client}</p>
      </div>
      <span
        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_COLORS[project.status] || STATUS_COLORS.BACKLOG}`}
      >
        {project.status.replace(/_/g, ' ')}
      </span>
    </button>
  );
}

function QuickActionButton({
  icon,
  label,
  onClick,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-md border border-slate-200/80 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-all hover:scale-[1.02] cursor-pointer ${color}`}
    >
      {icon}
      {label}
    </button>
  );
}

/* ─── loading skeleton ─────────────────────────────────────────────────── */

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6 p-6">
      <div className="h-8 w-72 rounded-lg bg-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 rounded-md bg-slate-200" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-80 rounded-md bg-slate-200" />
        <div className="h-80 rounded-md bg-slate-200" />
      </div>
    </div>
  );
}

/* ─── main component ───────────────────────────────────────────────────── */

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();
  const navigate = useNavigate();

  if (isLoading) return <DashboardSkeleton />;

  if (isError || !data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10">
        <AlertTriangle className="h-12 w-12 text-amber-400" />
        <p className="text-lg font-semibold text-slate-700">Failed to load dashboard</p>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      </div>
    );
  }

  const { stats } = data;
  const firstName = user?.name?.split(' ')[0] || 'there';
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="space-y-6 p-6">
        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {data.greeting}, {firstName}! 👋
            </h1>
            <p className="mt-0.5 text-sm text-slate-400">{today}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition-all hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Stats Cards ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Projects"
            value={stats.totalProjects}
            icon={<FolderKanban className="h-5 w-5" />}
            trend={`${stats.activeProjects} active`}
            gradient="bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-700"
            delay={0}
          />
          <StatCard
            label="My Tasks"
            value={stats.myTasks}
            icon={<ListTodo className="h-5 w-5" />}
            trend={`${stats.completedTasks} completed`}
            gradient="bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700"
            delay={50}
          />
          <StatCard
            label="Open Bugs"
            value={stats.openBugs}
            icon={<Bug className="h-5 w-5" />}
            trend={`${stats.myBugs} assigned to me`}
            gradient="bg-gradient-to-br from-rose-500 via-red-500 to-orange-600"
            delay={100}
          />
          <StatCard
            label="Team Members"
            value={stats.activeMembers}
            icon={<Users className="h-5 w-5" />}
            trend={`${stats.totalMembers} total`}
            gradient="bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700"
            delay={150}
          />
        </div>

        {/* ── Budget + Completed summary strip ───────────────────── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-md border border-slate-200/80 bg-white px-5 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Budget</p>
              <p className="text-xl font-extrabold text-slate-800">{formatCurrency(stats.totalBudget)}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-md border border-slate-200/80 bg-white px-5 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Completed Projects</p>
              <p className="text-xl font-extrabold text-slate-800">{stats.completedProjects}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-md border border-slate-200/80 bg-white px-5 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Tasks</p>
              <p className="text-xl font-extrabold text-slate-800">{stats.totalTasks}</p>
            </div>
          </div>
        </div>

        {/* ── Quick Actions ──────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3">
          <QuickActionButton
            icon={<Plus className="h-4 w-4 text-indigo-500" />}
            label="New Project"
            onClick={() => navigate('/projects')}
            color="hover:border-indigo-300"
          />
          <QuickActionButton
            icon={<Zap className="h-4 w-4 text-amber-500" />}
            label="View Board"
            onClick={() => navigate('/projects')}
            color="hover:border-amber-300"
          />
          <QuickActionButton
            icon={<Users className="h-4 w-4 text-emerald-500" />}
            label="Team"
            onClick={() => navigate('/teams')}
            color="hover:border-emerald-300"
          />
          <QuickActionButton
            icon={<Activity className="h-4 w-4 text-purple-500" />}
            label="Tech Talk"
            onClick={() => navigate('/tech-talk')}
            color="hover:border-purple-300"
          />
        </div>

        {/* ── Analytics charts ───────────────────────────────────── */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-800">Analytics</h2>
          </div>
          {data.charts && <DashboardCharts charts={data.charts} />}
        </div>

        {/* ── Main Grid: Tasks + Bugs ────────────────────────────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* My Tasks */}
          <div className="rounded-md border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <ListTodo className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-800">My Tasks</h2>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  {data.myTasks.length}
                </span>
              </div>
              <button
                onClick={() => navigate('/projects')}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:text-indigo-700 cursor-pointer"
              >
                View all <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-2">
              {data.myTasks.length === 0 ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-500">All caught up!</p>
                  <p className="text-xs text-slate-400">No tasks assigned to you right now.</p>
                </div>
              ) : (
                data.myTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onClick={() => navigate(`/projects/${task.projectId}?task=${task.id}`)}
                  />
                ))
              )}
            </div>
          </div>

          {/* My Bugs */}
          <div className="rounded-md border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
                  <Bug className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-800">My Bugs</h2>
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                  {data.myBugs.length}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              {data.myBugs.length === 0 ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-500">No bugs! 🎉</p>
                  <p className="text-xs text-slate-400">Nothing assigned to you.</p>
                </div>
              ) : (
                data.myBugs.map((bug) => <BugRow key={bug.id} bug={bug} />)
              )}
            </div>
          </div>
        </div>

        {/* ── Sprints + Activity + Projects ──────────────────────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Active Sprints */}
          <div className="lg:col-span-1 rounded-md border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                <Target className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-800">Active Sprints</h2>
            </div>
            <div className="space-y-3">
              {data.activeSprints.length === 0 ? (
                <div className="py-6 text-center">
                  <Clock className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-500">No active sprints</p>
                  <p className="text-xs text-slate-400">Start a sprint from a project board.</p>
                </div>
              ) : (
                data.activeSprints.map((s) => (
                  <SprintCard key={s.sprint.id} data={s} />
                ))
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-1 rounded-md border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                <Activity className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-800">Recent Activity</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recentActivity.length === 0 ? (
                <div className="py-6 text-center">
                  <Activity className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-500">No recent activity</p>
                </div>
              ) : (
                data.recentActivity.map((item) => (
                  <ActivityItem key={item.id + item.createdAt} item={item} />
                ))
              )}
            </div>
          </div>

          {/* Recent Projects */}
          <div className="lg:col-span-1 rounded-md border border-slate-200/80 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <FolderKanban className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-800">Recent Projects</h2>
              </div>
              <button
                onClick={() => navigate('/projects')}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:text-indigo-700 cursor-pointer"
              >
                All <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-1">
              {data.recentProjects.length === 0 ? (
                <div className="py-6 text-center">
                  <FolderKanban className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-semibold text-slate-500">No projects yet</p>
                </div>
              ) : (
                data.recentProjects.map((project) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    onClick={() => navigate(`/projects/${project.id}`)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
