import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Database, Search, Plus, X, Trash2, AlertCircle, RefreshCw, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/apiClient';
import { userService } from '../../services/user.service';
import { useProjects, useProjectStats, useProject, useCreateProject, useUpdateProject, useDeleteProject } from '../../hooks/useProjects';
import { useTeams } from '../../hooks/useTeams';
import type { ProjectPayload, ProjectQuery } from '../../services/project.service';
import type { Project, ProjectStatus, User } from '../../types/projects';
import { formatDate } from '../../utils/format';
import { CreateProjectDrawer } from './CreateProjectDrawer';
import { ProjectDetailDrawer } from './ProjectDetailDrawer';

type CardFilterType = 'all' | 'my-projects' | 'unassigned' | 'in-progress' | 'in-review' | 'done';

const PAGE_SIZE = 10;

/** Normalise an assignee to the exact shape the API expects (no extra keys). */
const toAssigneePayload = (assignee: User | null): User | null =>
  assignee ? { id: assignee.id, name: assignee.name, email: assignee.email } : null;

export const ProjectsPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { user: authUser, hasPermission } = useAuth();

  const canCreate = hasPermission('project:create');
  const canUpdate = hasPermission('project:update');
  const canDelete = hasPermission('project:delete');
  const canReadUsers = hasPermission('user:read');

  // Real users available as Project Managers (only fetched if allowed to read
  // users; create/edit roles always have user:read in the seeded role set).
  const { data: usersData } = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: () => userService.list({ page: 1, limit: 200, status: 'ACTIVE' }),
    enabled: canReadUsers,
  });
  const assignableUsers: User[] = useMemo(
    () => (usersData?.items ?? []).map((u) => ({ id: u.id, name: u.name, email: u.email })),
    [usersData],
  );

  const { data: teams } = useTeams();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCardFilter, setSelectedCardFilter] = useState<CardFilterType>('all');
  const [page, setPage] = useState(1);

  // Debounce the search box so we don't fire a request on every keystroke
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  // Reset to first page whenever the search term or card filter changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCardFilter]);

  // Build the server query from the active card filter + search + page
  const listQuery = useMemo<ProjectQuery>(() => {
    const q: ProjectQuery = { page, limit: PAGE_SIZE };
    if (debouncedSearch) q.search = debouncedSearch;
    switch (selectedCardFilter) {
      case 'my-projects': if (authUser) q.assigneeId = authUser.id; break;
      case 'unassigned': q.unassigned = true; break;
      case 'in-progress': q.status = 'IN_PROGRESS'; break;
      case 'in-review': q.status = 'IN_REVIEW'; break;
      case 'done': q.status = 'DONE'; break;
    }
    return q;
  }, [page, debouncedSearch, selectedCardFilter, authUser]);

  // Server state
  const { data, isLoading, isError, error, refetch, isFetching } = useProjects(listQuery);
  const { data: stats } = useProjectStats();
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  const deleteMutation = useDeleteProject();

  const projects = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Drawer toggles
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);

  // Delete confirmation state
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  // Deep-link support: ?open=<id> (from the quick panel) opens that project's
  // detail drawer. Fetched individually since it may not be on the current page.
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get('open');
  const { data: openProject } = useProject(openId);
  useEffect(() => {
    if (openProject) {
      setActiveProject(openProject);
      setIsDetailDrawerOpen(true);
      searchParams.delete('open');
      setSearchParams(searchParams, { replace: true });
    }
  }, [openProject, searchParams, setSearchParams]);

  // ?create=1 (from the navbar Create button) opens the create drawer.
  const createFlag = searchParams.get('create');
  useEffect(() => {
    if (!createFlag) return;
    if (canCreate) setIsCreateDrawerOpen(true);
    searchParams.delete('create');
    setSearchParams(searchParams, { replace: true });
  }, [createFlag, canCreate, searchParams, setSearchParams]);

  // Create project
  const handleCreateProject = async (newProjectData: ProjectPayload) => {
    try {
      await createMutation.mutateAsync({
        ...newProjectData,
        assignee: toAssigneePayload(newProjectData.assignee),
      });
      toast.success('Project created successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create project'));
      throw err;
    }
  };

  // Update project
  const handleUpdateProject = async (updatedProject: Project) => {
    try {
      const payload: Partial<ProjectPayload> = {
        name: updatedProject.name,
        client: updatedProject.client,
        email: updatedProject.email,
        phone: updatedProject.phone,
        status: updatedProject.status,
        assignee: toAssigneePayload(updatedProject.assignee),
        budget: updatedProject.budget,
        notes: updatedProject.notes,
      };
      const saved = await updateMutation.mutateAsync({ id: updatedProject.id, payload });
      toast.success('Project updated successfully');
      if (activeProject && activeProject.id === saved.id) setActiveProject(saved);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update project'));
      throw err;
    }
  };

  // Delete project
  const requestDelete = (project: Project, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setProjectToDelete(project);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    try {
      await deleteMutation.mutateAsync(projectToDelete.id);
      toast.success(`${projectToDelete.key} deleted`);
      if (activeProject?.id === projectToDelete.id) {
        setIsDetailDrawerOpen(false);
        setActiveProject(null);
      }
      setProjectToDelete(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete project'));
    }
  };

  const handleOpenProjectDetails = (project: Project) => {
    navigate(`/projects/${project.id}`);
  };

  const getStatusBadgeColor = (status: ProjectStatus) => {
    switch (status) {
      case 'BACKLOG': return 'slate';
      case 'TODO': return 'blue';
      case 'IN_PROGRESS': return 'amber';
      case 'IN_REVIEW': return 'fuchsia';
      case 'DONE': return 'indigo';
      case 'CANCELLED': return 'red';
      default: return 'slate';
    }
  };

  const toggleCardFilter = (filter: CardFilterType) => {
    setSelectedCardFilter((prev) => (prev === filter ? 'all' : filter));
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);

  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Page Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-primary-glow/15 text-primary rounded-md p-2 border border-primary/25 flex items-center justify-center transition-all duration-300">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Projects
              {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </h1>
            <p className="text-xs text-slate-500 font-semibold">{stats?.total ?? total} entries</p>
          </div>
        </div>

        {canCreate && (
          <Button variant="primary" size="md" onClick={() => setIsCreateDrawerOpen(true)} icon={<Plus className="h-4 w-4" />} className="font-semibold tracking-wide">
            Create Project
          </Button>
        )}
      </div>

      {/* Metric Cards summary bar (global counts from the API) */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card title="My Projects" value={stats?.myProjects ?? 0} isActive={selectedCardFilter === 'my-projects'} onClick={() => toggleCardFilter('my-projects')} tooltipText={`Projects assigned to you${authUser ? ` (${authUser.name})` : ''}`} />
        <Card title="Unassigned" value={stats?.unassigned ?? 0} isActive={selectedCardFilter === 'unassigned'} onClick={() => toggleCardFilter('unassigned')} tooltipText="Projects awaiting an assigned manager" />
        <Card title="In Progress" value={stats?.inProgress ?? 0} isActive={selectedCardFilter === 'in-progress'} onClick={() => toggleCardFilter('in-progress')} tooltipText="Projects currently in development" />
        <Card title="In Review" value={stats?.inReview ?? 0} isActive={selectedCardFilter === 'in-review'} onClick={() => toggleCardFilter('in-review')} tooltipText="Projects in client evaluation or code review" />
        <Card title="Completed" value={stats?.done ?? 0} isActive={selectedCardFilter === 'done'} onClick={() => toggleCardFilter('done')} tooltipText="Successfully finalized and delivered projects" />
        <Card title="Total Budget" value={formatCurrency(stats?.totalBudget ?? 0)} tooltipText="Sum of budgets across all projects" className="cursor-default hover:border-slate-200 bg-slate-50/50" />
      </div>

      {/* Search bar + active filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-200/40">
        <div className="w-full md:w-80">
          <Input
            placeholder="Search projects..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-slate-400" />}
            rightIcon={
              searchInput ? (
                <button onClick={() => setSearchInput('')} className="text-slate-400 hover:text-slate-600 cursor-pointer pointer-events-auto">
                  <X className="h-4.5 w-4.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {selectedCardFilter !== 'all' && (
          <span className="inline-flex items-center gap-1.5 text-xs text-primary bg-primary-glow/15 border border-primary/25 rounded-md px-2.5 py-1.5 font-bold transition-all duration-300 self-start md:self-auto">
            Filter: <span className="uppercase">{selectedCardFilter.replace('-', ' ')}</span>
            <button onClick={() => setSelectedCardFilter('all')} className="hover:text-primary-dark focus:outline-none cursor-pointer">
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm font-medium">Loading projects…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Could not load projects</h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5">{getApiErrorMessage(error)}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-4 w-4" />}>Retry</Button>
        </div>
      ) : (
        <>
          {/* Projects Data Table */}
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                <thead className="bg-slate-50/80 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                  <tr>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Key</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Project Name</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Client</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Client Email</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Budget</th>
                    <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Status</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Project Manager</th>
                    <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Created</th>
                    <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 bg-white/40">
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-slate-400 italic">
                        No projects found matching the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    projects.map((project) => {
                      return (
                        <tr key={project.id} onClick={() => handleOpenProjectDetails(project)} className="hover:bg-primary-glow/10 transition-colors cursor-pointer duration-150">
                          <td className="px-6 py-3.5 font-bold text-primary hover:text-primary-dark hover:underline transition-colors whitespace-nowrap">{project.key}</td>
                          <td className="px-6 py-3.5 font-semibold text-slate-900 whitespace-nowrap">{project.name}</td>
                          <td className="px-6 py-3.5 text-slate-600 font-medium whitespace-nowrap">{project.client}</td>
                          <td className="px-6 py-3.5 text-slate-500 font-mono text-xs whitespace-nowrap">{project.email}</td>
                          <td className="px-6 py-3.5 text-slate-800 font-bold text-xs whitespace-nowrap">{formatCurrency(project.budget)}</td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <Badge color={getStatusBadgeColor(project.status)}>{project.status}</Badge>
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-2">
                              {project.assignee ? (
                                <>
                                  <Avatar name={project.assignee.name} size="xs" />
                                  <span className="text-slate-700 font-medium text-xs">{project.assignee.name}</span>
                                </>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <div className="h-6 w-6 rounded-full border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 font-semibold text-[10px]">U</div>
                                  <span className="text-slate-400 italic text-xs">Unassigned</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-slate-500 text-xs whitespace-nowrap">{formatDate(project.createdAt)}</td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            {canDelete ? (
                              <button onClick={(e) => requestDelete(project, e)} title={`Delete ${project.key}`} className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-md transition-colors cursor-pointer focus:outline-none">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            ) : (
                              <span className="text-slate-300 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            {total > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-200/70 bg-slate-50/40">
                <p className="text-xs text-slate-500 font-medium">
                  Showing <span className="font-bold text-slate-700">{rangeStart}–{rangeEnd}</span> of{' '}
                  <span className="font-bold text-slate-700">{total}</span> projects
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isFetching} className="flex items-center gap-1 text-xs">
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </Button>
                  <span className="text-xs font-semibold text-slate-600 px-1">
                    Page {page} of {totalPages}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages || isFetching} className="flex items-center gap-1 text-xs">
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals & Slide-over panels */}
      <CreateProjectDrawer isOpen={isCreateDrawerOpen} onClose={() => setIsCreateDrawerOpen(false)} onSubmit={handleCreateProject} users={assignableUsers} teams={teams} />

      <ProjectDetailDrawer
        project={activeProject}
        isOpen={isDetailDrawerOpen}
        onClose={() => setIsDetailDrawerOpen(false)}
        onUpdate={handleUpdateProject}
        onDelete={(p) => requestDelete(p)}
        users={assignableUsers}
        teams={teams}
        canEdit={canUpdate}
        canDelete={canDelete}
      />

      <ConfirmDialog
        isOpen={!!projectToDelete}
        title="Delete project?"
        message={
          <>
            Are you sure you want to delete{' '}
            <span className="font-bold text-slate-800">{projectToDelete?.key}</span>{' '}
            <span className="font-semibold">“{projectToDelete?.name}”</span>? This action cannot be undone.
          </>
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
};
