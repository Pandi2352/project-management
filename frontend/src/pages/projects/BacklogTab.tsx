import React, { useMemo, useState } from 'react';
import {
  Plus, Trash2, Compass, Loader2, ListTodo, CheckSquare
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { getApiErrorMessage } from '../../services/apiClient';
import { useSprints } from '../../hooks/useBacklog';
import { useTasks, useUpdateTask, useDeleteTask, useCreateTask } from '../../hooks/useTracking';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { formatDate } from '../../utils/format';
import type { Task, TaskPriority, TaskPayload } from '../../types/tracking';

interface BacklogTabProps {
  projectId: string;
  canUpdate: boolean;
  onEditTask: (task: Task) => void;
}

export const BacklogTab: React.FC<BacklogTabProps> = ({ projectId, canUpdate, onEditTask }) => {
  const toast = useToast();
  const { data: sprints = [] } = useSprints(projectId);
  const { data: tasks = [], isLoading: tasksLoading } = useTasks(projectId);
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const createTaskMutation = useCreateTask();

  const [addingTask, setAddingTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('MEDIUM');

  // Delete task confirmation
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);

  const activeSprints = useMemo(() => sprints.filter((s) => s.status !== 'COMPLETED'), [sprints]);
  const backlogTasks = useMemo(() => tasks.filter((t) => !t.sprintId && !t.archived), [tasks]);

  const sprintOptions = useMemo(() => {
    return [
      { value: 'backlog', label: 'Backlog (Unassigned)' },
      ...activeSprints.map((s) => ({ value: s.id, label: `Assign to ${s.name}` })),
    ];
  }, [activeSprints]);

  const handleQuickAddTask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newTitle.trim()) {
      setAddingTask(false);
      return;
    }
    try {
      await createTaskMutation.mutateAsync({
        title: newTitle.trim(),
        projectId,
        sprintId: null,
        status: 'TODO',
        priority: newPriority,
      });
      toast.success('Task created in Backlog');
      setNewTitle('');
      setAddingTask(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create task'));
    }
  };

  const handleAssignSprint = async (task: Task, sprintId: string) => {
    try {
      const payload: Partial<TaskPayload> = {
        sprintId: sprintId === 'backlog' ? null : sprintId,
      };
      await updateTaskMutation.mutateAsync({
        id: task.id,
        payload,
        projectId,
      });
      toast.success(sprintId === 'backlog' ? 'Moved to Backlog' : 'Task assigned to sprint');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update task'));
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

  if (tasksLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Backlog Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <ListTodo className="h-4.5 w-4.5 text-indigo-500" />
            Project Backlog
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Capture unassigned tasks here. You can assign them directly to active or planned sprints.
          </p>
        </div>
        {canUpdate && (
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setAddingTask(true)}
          >
            Add Task
          </Button>
        )}
      </div>

      {/* Quick Add Form Row */}
      {addingTask && (
        <form onSubmit={handleQuickAddTask} className="flex flex-col md:flex-row gap-3 bg-slate-50 p-4 rounded-xl border border-indigo-200">
          <input
            autoFocus
            type="text"
            placeholder="What needs to be done? Enter task title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 focus:border-indigo-400 outline-none transition-all bg-white"
            required
          />
          <div className="w-[120px]">
            <Select
              value={newPriority}
              options={[
                { value: 'LOW', label: 'Low Priority' },
                { value: 'MEDIUM', label: 'Medium Priority' },
                { value: 'HIGH', label: 'High Priority' },
              ]}
              onChange={(val) => setNewPriority(val as TaskPriority)}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="ghost" type="button" onClick={() => setAddingTask(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" type="submit" isLoading={createTaskMutation.isPending}>
              Create Task
            </Button>
          </div>
        </form>
      )}

      {/* Backlog Tasks List */}
      {backlogTasks.length === 0 ? (
        <div className="text-center text-xs text-slate-500 py-12 bg-white border border-slate-200 border-dashed rounded-xl flex flex-col items-center justify-center p-6">
          <Compass className="h-8 w-8 text-slate-350 mb-2 animate-pulse" />
          <p className="font-bold text-slate-650 uppercase tracking-wider">Backlog is Empty</p>
          <p className="text-slate-400 mt-1 max-w-sm leading-relaxed">
            All tasks are currently assigned to sprints, or you haven't created any tasks yet. Click "Add Task" to start capturing backlog items.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/85 text-left text-sm">
              <thead className="bg-slate-50/70 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Task Title</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Status</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Priority</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Assignee</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Due Date</th>
                  {canUpdate && <th className="px-6 py-3.5 font-extrabold text-center whitespace-nowrap">Sprint</th>}
                  {canUpdate && <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white/40">
                {backlogTasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => onEditTask(task)}
                    className="hover:bg-indigo-50/20 transition-all cursor-pointer"
                  >
                    <td className="px-6 py-3.5 whitespace-nowrap">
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
                    <td className="px-6 py-3.5 whitespace-nowrap">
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
                    <td className="px-6 py-3.5 whitespace-nowrap">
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
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      {task.assigneeId ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar name={task.assigneeId.name} size="xs" />
                          <span className="text-xs text-slate-700 font-semibold">{task.assigneeId.name}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-xs font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap text-xs text-slate-500 font-semibold">
                      {task.dueDate ? formatDate(task.dueDate) : <span className="text-slate-400 italic font-normal">—</span>}
                    </td>
                    {canUpdate && (
                      <td className="px-6 py-3.5 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-block w-[150px] text-left">
                          <Select
                            value={task.sprintId || 'backlog'}
                            options={sprintOptions}
                            onChange={(val) => handleAssignSprint(task, val)}
                          />
                        </div>
                      </td>
                    )}
                    {canUpdate && (
                      <td className="px-4 py-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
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
        </div>
      )}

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
