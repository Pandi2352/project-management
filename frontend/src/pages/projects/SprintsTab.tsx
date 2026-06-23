import React, { useMemo, useState } from 'react';
import {
  Plus, CalendarDays, Trash2, Play, CheckCircle2, Loader2, History,
  ChevronDown, ChevronRight, X, Compass, CheckSquare
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { getApiErrorMessage } from '../../services/apiClient';
import { useSprints, useSprintMutations } from '../../hooks/useBacklog';
import { useTasks, useUpdateTask, useDeleteTask, useCreateTask } from '../../hooks/useTracking';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { formatDate } from '../../utils/format';
import type { Sprint } from '../../types/backlog';
import type { Task, TaskPayload } from '../../types/tracking';

interface SprintsTabProps {
  projectId: string;
  canUpdate: boolean;
  onEditTask: (task: Task) => void;
}

const sprintStatusColor = (s: Sprint['status']) =>
  s === 'ACTIVE' ? 'bg-emerald-500' : s === 'COMPLETED' ? 'bg-slate-400' : 'bg-blue-500';

export const SprintsTab: React.FC<SprintsTabProps> = ({ projectId, canUpdate, onEditTask }) => {
  const toast = useToast();
  const { data: sprints = [], isLoading: sprintsLoading } = useSprints(projectId);
  const { data: tasks = [], isLoading: tasksLoading } = useTasks(projectId);
  const sprintMut = useSprintMutations(projectId);
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const createTaskMutation = useCreateTask();

  const [isNewSprintOpen, setIsNewSprintOpen] = useState(false);
  const [sprintName, setSprintName] = useState('');
  const [sprintGoal, setSprintGoal] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Quick task creation per sprint
  const [addingToSprintId, setAddingToSprintId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Delete task confirmation
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);

  const activeSprints = useMemo(() => sprints.filter((s) => s.status !== 'COMPLETED'), [sprints]);
  const completedSprints = useMemo(() => sprints.filter((s) => s.status === 'COMPLETED'), [sprints]);

  const sprintOptions = useMemo(() => {
    return [
      { value: 'backlog', label: 'Move to Backlog' },
      ...activeSprints.map((s) => ({ value: s.id, label: `Move to ${s.name}` })),
    ];
  }, [activeSprints]);

  const toggleCollapse = (id: string) => {
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));
  };

  const handleCreateSprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sprintName.trim()) {
      toast.error('Sprint name is required');
      return;
    }
    try {
      await sprintMut.create.mutateAsync({ name: sprintName.trim(), goal: sprintGoal.trim() });
      toast.success('Sprint created successfully');
      setSprintName('');
      sprintGoal && setSprintGoal('');
      setIsNewSprintOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create sprint'));
    }
  };

  const handleStartSprint = async (sprintId: string) => {
    try {
      await sprintMut.start.mutateAsync(sprintId);
      toast.success('Sprint started successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to start sprint'));
    }
  };

  const handleCompleteSprint = async (sprintId: string) => {
    try {
      await sprintMut.complete.mutateAsync(sprintId);
      toast.success('Sprint completed successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to complete sprint'));
    }
  };

  const handleQuickAddTask = async (sprintId: string) => {
    if (!newTaskTitle.trim()) {
      setAddingToSprintId(null);
      return;
    }
    try {
      await createTaskMutation.mutateAsync({
        title: newTaskTitle.trim(),
        projectId,
        sprintId,
        status: 'TODO',
        priority: 'MEDIUM',
      });
      toast.success('Task added to sprint');
      setNewTaskTitle('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create task'));
    }
  };

  const handleMoveTask = async (task: Task, targetValue: string) => {
    try {
      const payload: Partial<TaskPayload> = {
        sprintId: targetValue === 'backlog' ? null : targetValue,
      };
      await updateTaskMutation.mutateAsync({
        id: task.id,
        payload,
        projectId,
      });
      toast.success(targetValue === 'backlog' ? 'Task moved to Backlog' : 'Task moved to Sprint');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to move task'));
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDeleteId) return;
    try {
      await deleteTaskMutation.mutateAsync({ id: taskToDeleteId, projectId });
      toast.success('Task deleted successfully');
      setTaskToDeleteId(null);
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  if (sprintsLoading || tasksLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Sprints Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <CalendarDays className="h-4.5 w-4.5 text-indigo-500" />
            Sprint Management
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Create sprints, add tasks directly to them, and track progress of the active sprint.
          </p>
        </div>
        {canUpdate && (
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setIsNewSprintOpen(true)}
          >
            Create Sprint
          </Button>
        )}
      </div>

      {/* Sprints List */}
      {activeSprints.length === 0 ? (
        <div className="text-center text-xs text-slate-500 py-12 bg-white border border-slate-200 border-dashed rounded-xl flex flex-col items-center justify-center p-6">
          <Compass className="h-8 w-8 text-slate-350 mb-2 animate-pulse" />
          <p className="font-bold text-slate-650 uppercase tracking-wider">No Active Sprints</p>
          <p className="text-slate-400 mt-1 max-w-sm leading-relaxed">
            Create a sprint using the button above, then assign tasks to plan your work cycle.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeSprints.map((sprint) => {
            const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id && !t.archived);
            const isCollapsed = collapsed[sprint.id];
            const completedCount = sprintTasks.filter((t) => t.status === 'DONE').length;
            const progressPercent = sprintTasks.length > 0
              ? Math.round((completedCount / sprintTasks.length) * 100)
              : 0;

            return (
              <div key={sprint.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:border-slate-300 transition-all">
                {/* Sprint Header Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 py-4 bg-slate-50/80 border-b border-slate-100 select-none">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => toggleCollapse(sprint.id)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0 transition-colors"
                    >
                      {isCollapsed ? <ChevronRight className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
                    </button>
                    <span className={`h-3 w-3 rounded-full shrink-0 ${sprintStatusColor(sprint.status)}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-800 truncate">{sprint.name}</span>
                        <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${sprint.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {sprint.status}
                        </span>
                      </div>
                      {sprint.goal && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5 font-medium">🎯 {sprint.goal}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end md:self-auto shrink-0">
                    {/* Progress details */}
                    <div className="flex flex-col items-end">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Progress</span>
                      <span className="text-xs font-black text-slate-700">
                        {completedCount}/{sprintTasks.length} tasks ({progressPercent}%)
                      </span>
                    </div>

                    {/* Controls */}
                    {canUpdate && sprint.status === 'PLANNED' && (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => handleStartSprint(sprint.id)}
                      >
                        Start Sprint
                      </Button>
                    )}
                    {canUpdate && sprint.status === 'ACTIVE' && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                        onClick={() => handleCompleteSprint(sprint.id)}
                      >
                        Complete Sprint
                      </Button>
                    )}
                    {canUpdate && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete ${sprint.name}? Any assigned tasks will be moved back to Backlog.`)) {
                            sprintMut.remove.mutate(sprint.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition cursor-pointer"
                        title="Delete Sprint"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Sprint Tasks Table */}
                {!isCollapsed && (
                  <div className="p-4 space-y-3">
                    {sprintTasks.length === 0 ? (
                      <div className="text-center text-xs text-slate-400 italic border border-dashed border-slate-200 rounded-xl py-8 bg-slate-50/20">
                        No tasks assigned to this sprint. Add a task below or assign one from the Backlog.
                      </div>
                    ) : (
                      <div className="border border-slate-250/70 rounded-xl overflow-hidden bg-white/40">
                        <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
                          <thead className="bg-slate-50/60 text-slate-500 font-bold text-xs uppercase tracking-wider">
                            <tr>
                              <th className="px-5 py-3 font-extrabold whitespace-nowrap">Task Title</th>
                              <th className="px-5 py-3 font-extrabold whitespace-nowrap">Status</th>
                              <th className="px-5 py-3 font-extrabold whitespace-nowrap">Priority</th>
                              <th className="px-5 py-3 font-extrabold whitespace-nowrap">Assignee</th>
                              <th className="px-5 py-3 font-extrabold whitespace-nowrap">Due Date</th>
                              {canUpdate && <th className="px-5 py-3 font-extrabold text-center whitespace-nowrap">Sprint</th>}
                              {canUpdate && <th className="px-4 py-3 font-extrabold text-center whitespace-nowrap">Actions</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white/40">
                            {sprintTasks.map((task) => (
                              <tr
                                key={task.id}
                                onClick={() => onEditTask(task)}
                                className="hover:bg-indigo-50/20 transition-all cursor-pointer"
                              >
                                <td className="px-5 py-3 whitespace-nowrap">
                                  <div className="font-bold text-slate-800 text-xs tracking-tight flex items-center gap-1.5 flex-wrap">
                                    {task.key && (
                                      <span className="text-[10px] font-bold text-primary bg-primary-glow/10 border border-primary/20 rounded px-1.5 py-0.5 font-mono select-none">
                                        {task.key}
                                      </span>
                                    )}
                                    <span>{task.title}</span>
                                    {task.subtasks && task.subtasks.length > 0 && (
                                      <span 
                                        title="Subtasks progress"
                                        className="inline-flex items-center gap-1 text-[9px] font-bold text-slate-500 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded ml-1.5 cursor-help"
                                      >
                                        <CheckSquare className="h-3 w-3 text-slate-400" />
                                        {task.subtasks.filter(s => s.status === 'DONE' || s.completed).length}/{task.subtasks.length}
                                      </span>
                                    )}
                                  </div>
                                  {task.description && (
                                    <div className="text-[10px] text-slate-400 truncate max-w-sm mt-0.5 font-medium">
                                      {task.description}
                                    </div>
                                  )}
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  <Badge
                                    color={
                                      task.status === 'DONE'
                                        ? 'indigo'
                                        : task.status === 'IN_REVIEW'
                                        ? 'fuchsia'
                                        : task.status === 'IN_PROGRESS'
                                        ? 'amber'
                                        : 'blue'
                                    }
                                  >
                                    {task.status.replace('_', ' ')}
                                  </Badge>
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  <Badge
                                    color={
                                      task.priority === 'HIGH'
                                        ? 'red'
                                        : task.priority === 'MEDIUM'
                                        ? 'blue'
                                        : 'slate'
                                    }
                                  >
                                    {task.priority}
                                  </Badge>
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  {task.assigneeId ? (
                                    <div className="flex items-center gap-1.5">
                                      <Avatar name={task.assigneeId.name} size="xs" />
                                      <span className="text-xs text-slate-700 font-semibold">{task.assigneeId.name}</span>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-xs font-medium">Unassigned</span>
                                  )}
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap text-xs text-slate-500 font-semibold">
                                  {task.dueDate ? formatDate(task.dueDate) : <span className="text-slate-400 italic font-normal">—</span>}
                                </td>
                                {canUpdate && (
                                  <td className="px-5 py-3 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                                    <div className="inline-block w-[130px] text-left">
                                      <Select
                                        value={task.sprintId || ''}
                                        options={sprintOptions}
                                        onChange={(val) => handleMoveTask(task, val)}
                                      />
                                    </div>
                                  </td>
                                )}
                                {canUpdate && (
                                  <td className="px-4 py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      onClick={() => setTaskToDeleteId(task.id)}
                                      className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition cursor-pointer"
                                      title="Delete Task"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Sprint Quick Add Row */}
                    {canUpdate && (
                      <div className="pt-2 border-t border-slate-100">
                        {addingToSprintId === sprint.id ? (
                          <div className="flex items-center gap-2 bg-slate-50 border border-indigo-200 rounded-xl px-3 py-2">
                            <Plus className="h-4 w-4 text-indigo-500 shrink-0 animate-pulse" />
                            <input
                              autoFocus
                              value={newTaskTitle}
                              onChange={(e) => setNewTaskTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleQuickAddTask(sprint.id);
                                if (e.key === 'Escape') {
                                  setAddingToSprintId(null);
                                  setNewTaskTitle('');
                                }
                              }}
                              placeholder="New task title... (Press Enter to save, Esc to cancel)"
                              className="flex-1 text-xs bg-transparent focus:outline-none text-slate-800 placeholder-slate-400 font-semibold"
                            />
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleQuickAddTask(sprint.id)}
                              isLoading={createTaskMutation.isPending}
                            >
                              Add Task
                            </Button>
                            <button
                              onClick={() => {
                                setAddingToSprintId(null);
                                setNewTaskTitle('');
                              }}
                              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setAddingToSprintId(sprint.id);
                              setNewTaskTitle('');
                            }}
                            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" /> Quick Create Task in Sprint
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Sprints Toggle */}
      {completedSprints.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:border-slate-350 transition-colors">
          <button
            onClick={() => setShowCompleted((v) => !v)}
            className="w-full flex items-center justify-between px-5 py-3 text-left cursor-pointer hover:bg-slate-50/50 transition-colors select-none"
          >
            <span className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-wider">
              <History className="h-4.5 w-4.5 text-slate-400" /> Completed Sprints
              <span className="text-xs text-slate-400 font-bold">({completedSprints.length})</span>
            </span>
            {showCompleted ? <ChevronDown className="h-4.5 w-4.5 text-slate-400" /> : <ChevronRight className="h-4.5 w-4.5 text-slate-400" />}
          </button>

          {showCompleted && (
            <div className="px-5 pb-5 divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/10">
              {completedSprints.map((sprint) => {
                const sprintTasks = tasks.filter((t) => t.sprintId === sprint.id);
                const doneCount = sprintTasks.filter((t) => t.status === 'DONE').length;
                return (
                  <div key={sprint.id} className="py-4 first:pt-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-700">{sprint.name}</span>
                        {sprint.endDate && (
                          <span className="text-[10px] text-slate-400 font-bold">
                            ended {new Date(sprint.endDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        {doneCount}/{sprintTasks.length} tasks completed
                      </span>
                    </div>
                    {sprintTasks.length > 0 ? (
                      <ul className="space-y-1">
                        {sprintTasks.map((t) => (
                          <li
                            key={t.id}
                            onClick={() => onEditTask(t)}
                            className="flex items-center gap-2 text-xs text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${t.status === 'DONE' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                            <span className={`truncate font-medium ${t.status === 'DONE' ? 'line-through text-slate-400' : ''}`}>{t.title}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">No tasks in this completed sprint.</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* New Sprint Modal */}
      <Modal
        isOpen={isNewSprintOpen}
        onClose={() => setIsNewSprintOpen(false)}
        title="Create New Sprint"
        size="sm"
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setIsNewSprintOpen(false)} type="button">Cancel</Button>
            <Button variant="primary" onClick={handleCreateSprint} type="submit" isLoading={sprintMut.create.isPending}>
              Create Sprint
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateSprint} className="space-y-4">
          <Input
            label="Sprint Name"
            placeholder="e.g. Sprint 1, Iteration 2"
            value={sprintName}
            onChange={(e) => setSprintName(e.target.value)}
            required
            autoFocus
          />
          <Input
            label="Sprint Goal (Optional)"
            placeholder="e.g. Deliver core dashboards and auth hardening"
            value={sprintGoal}
            onChange={(e) => setSprintGoal(e.target.value)}
          />
        </form>
      </Modal>

      {/* Task Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!taskToDeleteId}
        title="Delete task?"
        message="Are you sure you want to delete this task? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteTaskMutation.isPending}
        onConfirm={handleDeleteTask}
        onCancel={() => setTaskToDeleteId(null)}
      />
    </div>
  );
};
