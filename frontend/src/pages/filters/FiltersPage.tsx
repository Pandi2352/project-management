import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  Bookmark,
  BookmarkPlus,
  X,
  ListTodo,
  Bug as BugIcon,
  Inbox,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Select } from '../../components/common/Select';
import { Avatar } from '../../components/common/Avatar';
import { Pagination } from '../../components/common/Pagination';
import { useProjects } from '../../hooks/useProjects';
import { useUsers } from '../../hooks/useUsers';
import {
  useTaskSearch,
  useBugSearch,
  useSavedFilters,
  useCreateSavedFilter,
  useDeleteSavedFilter,
} from '../../hooks/useSearch';
import { useToast } from '../../components/common/toast/ToastContext';
import type { SearchCriteria } from '../../services/search.service';
import type { SavedFilterType } from '../../services/savedFilters.service';
import { formatDate } from '../../utils/format';

type Mode = SavedFilterType; // 'tasks' | 'bugs'

const TASK_STATUS = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
const BUG_STATUS = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const opt = (vals: string[], anyLabel: string) => [
  { value: '', label: anyLabel },
  ...vals.map((v) => ({ value: v, label: v.replace(/_/g, ' ') })),
];

const statusColor: Record<string, any> = {
  TODO: 'slate', IN_PROGRESS: 'blue', IN_REVIEW: 'amber', DONE: 'green',
  OPEN: 'red', RESOLVED: 'green', CLOSED: 'slate',
};
const priorityColor: Record<string, any> = { LOW: 'slate', MEDIUM: 'blue', HIGH: 'amber' };
const severityColor: Record<string, any> = { LOW: 'slate', MEDIUM: 'blue', HIGH: 'amber', CRITICAL: 'red' };

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export const FiltersPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [mode, setMode] = useState<Mode>('tasks');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [severity, setSeverity] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [filterName, setFilterName] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const debouncedQ = useDebounced(q, 350);

  // Any filter change returns to page 1 (page itself is excluded from deps).
  useEffect(() => {
    setPage(1);
  }, [debouncedQ, status, priority, severity, projectId, assigneeId, mode, limit]);

  const { data: projectsPage } = useProjects({ limit: 100 });
  const { data: usersPage } = useUsers({ limit: 500 });
  const projects = projectsPage?.items ?? [];
  const users = usersPage?.items ?? [];

  const criteria: SearchCriteria = useMemo(
    () => ({
      q: debouncedQ || undefined,
      status: status || undefined,
      priority: mode === 'tasks' ? priority || undefined : undefined,
      severity: mode === 'bugs' ? severity || undefined : undefined,
      projectId: projectId || undefined,
      assigneeId: assigneeId || undefined,
      page,
      limit,
    }),
    [debouncedQ, status, priority, severity, projectId, assigneeId, mode, page, limit],
  );

  const taskSearch = useTaskSearch(criteria, mode === 'tasks');
  const bugSearch = useBugSearch(criteria, mode === 'bugs');
  const isLoading = mode === 'tasks' ? taskSearch.isFetching : bugSearch.isFetching;
  const taskRows = taskSearch.data?.items ?? [];
  const bugRows = bugSearch.data?.items ?? [];
  const result = mode === 'tasks' ? taskSearch.data : bugSearch.data;
  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 1;
  const count = mode === 'tasks' ? taskRows.length : bugRows.length;

  const { data: saved = [] } = useSavedFilters();
  const createFilter = useCreateSavedFilter();
  const deleteFilter = useDeleteSavedFilter();

  const projectOptions = [{ value: '', label: 'All projects' }, ...projects.map((p) => ({ value: p.id, label: `${p.key} · ${p.name}` }))];
  const userOptions = [{ value: '', label: 'Anyone' }, ...users.map((u) => ({ value: u.id, label: u.name }))];

  const activeCriteriaCount = [status, priority, severity, projectId, assigneeId].filter(Boolean).length + (debouncedQ ? 1 : 0);

  const switchMode = (m: Mode) => {
    setMode(m);
    setStatus('');
    setPriority('');
    setSeverity('');
  };

  const resetFilters = () => {
    setQ(''); setStatus(''); setPriority(''); setSeverity(''); setProjectId(''); setAssigneeId('');
  };

  const handleSave = () => {
    const name = filterName.trim();
    if (!name) {
      toast.error('Give your filter a name');
      return;
    }
    createFilter.mutate(
      { name, type: mode, criteria },
      {
        onSuccess: () => {
          toast.success('Filter saved');
          setFilterName('');
        },
        onError: () => toast.error('Could not save filter'),
      },
    );
  };

  const applySaved = (f: (typeof saved)[number]) => {
    setMode(f.type);
    const c = f.criteria || {};
    setQ(c.q ?? '');
    setStatus(c.status ?? '');
    setPriority(c.priority ?? '');
    setSeverity(c.severity ?? '');
    setProjectId(c.projectId ?? '');
    setAssigneeId(c.assigneeId ?? '');
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="space-y-5 p-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-indigo-50 text-indigo-500">
            <Filter className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Search &amp; Filters</h1>
            <p className="text-sm text-slate-500">Find tasks and bugs across every project.</p>
          </div>
        </div>

        {/* Saved filters */}
        {saved.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400">
              <Bookmark className="h-3.5 w-3.5" /> Saved:
            </span>
            {saved.map((f) => (
              <span key={f.id} className="group inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-primary/40">
                <button onClick={() => applySaved(f)} className="cursor-pointer hover:text-primary">
                  {f.name}
                  <span className="ml-1 text-[10px] font-medium text-slate-400">{f.type}</span>
                </button>
                <button
                  onClick={() => deleteFilter.mutate(f.id)}
                  className="text-slate-300 hover:text-red-500 cursor-pointer"
                  title="Delete saved filter"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="space-y-3 rounded-md border border-slate-200 bg-white p-4">
          {/* Mode toggle + search */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex rounded-md border border-slate-200 p-0.5">
              <button
                onClick={() => switchMode('tasks')}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${mode === 'tasks' ? 'bg-primary text-white' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <ListTodo className="h-3.5 w-3.5" /> Tasks
              </button>
              <button
                onClick={() => switchMode('bugs')}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${mode === 'bugs' ? 'bg-primary text-white' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <BugIcon className="h-3.5 w-3.5" /> Bugs
              </button>
            </div>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${mode} by title…`}
                className="h-[38px] w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
              />
            </div>
          </div>

          {/* Filters row */}
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
            <Select
              value={status}
              options={opt(mode === 'tasks' ? TASK_STATUS : BUG_STATUS, 'Any status')}
              onChange={setStatus}
              placeholder="Any status"
            />
            {mode === 'tasks' ? (
              <Select value={priority} options={opt(PRIORITIES, 'Any priority')} onChange={setPriority} placeholder="Any priority" />
            ) : (
              <Select value={severity} options={opt(SEVERITIES, 'Any severity')} onChange={setSeverity} placeholder="Any severity" />
            )}
            <Select value={projectId} options={projectOptions} onChange={setProjectId} placeholder="All projects" />
            <Select value={assigneeId} options={userOptions} onChange={setAssigneeId} placeholder="Anyone" />
          </div>

          {/* Save + reset */}
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <input
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Name this filter…"
                className="h-[34px] w-48 rounded-md border border-slate-300 px-3 text-xs focus:border-primary focus:outline-none"
              />
              <button
                onClick={handleSave}
                disabled={createFilter.isPending}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-bold text-white hover:bg-primary-dark cursor-pointer disabled:opacity-50"
              >
                <BookmarkPlus className="h-3.5 w-3.5" /> Save filter
              </button>
            </div>
            {activeCriteriaCount > 0 && (
              <button onClick={resetFilters} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer">
                <X className="h-3.5 w-3.5" /> Clear {activeCriteriaCount} filter{activeCriteriaCount > 1 ? 's' : ''}
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-xs font-bold text-slate-600">
              {total} {mode === 'tasks' ? 'task' : 'bug'}{total === 1 ? '' : 's'} found
            </span>
            {isLoading && <span className="text-[11px] font-medium text-slate-400 animate-pulse">Searching…</span>}
          </div>

          {count === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
              <Inbox className="h-9 w-9 text-slate-300" />
              <p className="text-sm font-medium text-slate-500">No matching {mode}</p>
              <p className="text-xs text-slate-400">Try adjusting your search or filters.</p>
            </div>
          ) : mode === 'tasks' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Key</th>
                    <th className="px-4 py-2.5">Title</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Assignee</th>
                    <th className="px-4 py-2.5">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {taskRows.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`/projects/${t.projectId}?task=${t.key || t.id}`)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-400">{t.key || '—'}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{t.title}</td>
                      <td className="px-4 py-2.5"><Badge color={statusColor[t.status] ?? 'slate'} size="xs">{t.status.replace(/_/g, ' ')}</Badge></td>
                      <td className="px-4 py-2.5"><Badge color={priorityColor[t.priority] ?? 'slate'} size="xs">{t.priority}</Badge></td>
                      <td className="px-4 py-2.5 text-slate-500">{t.projectKey}</td>
                      <td className="px-4 py-2.5">
                        {t.assigneeName ? (
                          <span className="inline-flex items-center gap-1.5"><Avatar name={t.assigneeName} size="xs" /><span className="text-slate-600">{t.assigneeName}</span></span>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{t.dueDate ? formatDate(t.dueDate) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Title</th>
                    <th className="px-4 py-2.5">Severity</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Assignee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bugRows.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => navigate(`/projects/${b.projectId}`)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{b.title}</td>
                      <td className="px-4 py-2.5"><Badge color={severityColor[b.severity] ?? 'slate'} size="xs">{b.severity}</Badge></td>
                      <td className="px-4 py-2.5"><Badge color={statusColor[b.status] ?? 'slate'} size="xs">{b.status.replace(/_/g, ' ')}</Badge></td>
                      <td className="px-4 py-2.5 text-slate-500">{b.projectKey}</td>
                      <td className="px-4 py-2.5">
                        {b.assigneeName ? (
                          <span className="inline-flex items-center gap-1.5"><Avatar name={b.assigneeName} size="xs" /><span className="text-slate-600">{b.assigneeName}</span></span>
                        ) : <span className="text-slate-300">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {total > 0 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
          )}
        </div>
      </div>
    </div>
  );
};
