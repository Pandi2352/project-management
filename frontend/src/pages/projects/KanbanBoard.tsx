import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  Calendar,
  User,
  GripVertical,
  FolderDot,
  ArrowLeft,
  ChevronRight,
  Flag,
  CheckSquare,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { formatDate } from '../../utils/format';
import { labelChip } from '../../utils/labels';
import type { Task, TaskStatus, TaskPriority, TaskPayload } from '../../types/tracking';
import type { ProjectLabel } from '../../types/projects';
import { TaskCardMenu } from './TaskCardMenu';
import { coverClass } from './taskCovers';


// ─── Column Config ─────────────────────────────────────────────────────────────

const COLUMNS: { status: TaskStatus; label: string; color: string; dot: string; ring: string; bg: string }[] = [
  {
    status: 'TODO',
    label: 'To Do',
    color: 'text-blue-800',
    dot: 'bg-blue-500',
    ring: 'ring-blue-200',
    bg: 'bg-blue-50/60 border-blue-200/70',
  },
  {
    status: 'IN_PROGRESS',
    label: 'In Progress',
    color: 'text-amber-800',
    dot: 'bg-amber-500',
    ring: 'ring-amber-200',
    bg: 'bg-amber-50/60 border-amber-200/70',
  },
  {
    status: 'IN_REVIEW',
    label: 'In Review',
    color: 'text-fuchsia-800',
    dot: 'bg-fuchsia-500',
    ring: 'ring-fuchsia-200',
    bg: 'bg-fuchsia-50/60 border-fuchsia-200/70',
  },
  {
    status: 'DONE',
    label: 'Completed',
    color: 'text-indigo-800',
    dot: 'bg-indigo-500',
    ring: 'ring-indigo-200',
    bg: 'bg-indigo-50/60 border-indigo-200/70',
  },
];

const PRIORITY_COLOR: Record<TaskPriority, 'red' | 'blue' | 'slate'> = {
  HIGH: 'red',
  MEDIUM: 'blue',
  LOW: 'slate',
};

const PRIORITY_DOT: Record<TaskPriority, string> = {
  HIGH: 'bg-red-500',
  MEDIUM: 'bg-blue-500',
  LOW: 'bg-slate-400',
};

// ─── Task Card ─────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  isDragging?: boolean;
  canUpdate: boolean;
  projectId: string;
  catalogue?: ProjectLabel[];
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onShift: (task: Task, direction: 'left' | 'right') => void;
  columnStatus: TaskStatus;
  onUpdateTask: (taskId: string, payload: Partial<TaskPayload>) => void;
}

function TaskCard({
  task,
  isDragging = false,
  canUpdate,
  projectId,
  catalogue = [],
  onEdit,
  onDelete,
  onShift,
  columnStatus,
  onUpdateTask,
}: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.35 : 1,
  };

  const isFirst = columnStatus === 'TODO';
  const isLast = columnStatus === 'DONE';

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onEdit(task)}
      className={`bg-white border rounded-md p-2.5 cursor-pointer group relative flex flex-col gap-1.5 transition-colors duration-150 select-none shadow-none
        ${task.cover ? 'pt-4' : ''}
        ${isDragging
          ? 'border-primary/45 ring-2 ring-primary/20 scale-[1.01]'
          : task.flagged
            ? 'bg-amber-50/40 border-amber-300 hover:border-amber-400 hover:bg-amber-50/60'
            : 'border-slate-200 hover:border-slate-350 hover:bg-slate-50/10'
        }`}
    >
      {task.cover && (
        <div className={`h-1.5 w-full rounded-t-md absolute top-0 left-0 ${coverClass(task.cover)}`} />
      )}

      {/* Drag handle + shift arrows */}
      <div
        className="absolute left-0 top-0 bottom-0 flex items-center px-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          {...attributes}
          {...listeners}
          className="p-1 rounded cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          title="Drag to reorder or move"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Arrow controls */}
      {canUpdate && (
        <div
          className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden transition-all duration-150 shadow-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onShift(task, 'left')}
            disabled={isFirst}
            className="p-1 hover:bg-slate-100 text-slate-500 disabled:opacity-25 cursor-pointer transition"
            title="Move Left"
          >
            <ArrowLeft className="h-3 w-3" />
          </button>
          <span className="w-px h-4 bg-slate-200" />
          <button
            onClick={() => onShift(task, 'right')}
            disabled={isLast}
            className="p-1 hover:bg-slate-100 text-slate-500 disabled:opacity-25 border-l border-slate-200 cursor-pointer transition"
            title="Move Right"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Priority + Due Date */}
      <div className="flex items-center justify-between pl-5">
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority]} shrink-0`} />
          {task.key && (
            <span className="text-[10px] font-extrabold text-slate-400 font-mono tracking-tight">{task.key}</span>
          )}
          <Badge color={PRIORITY_COLOR[task.priority]} size="xs">{task.priority}</Badge>
          {task.flagged && (
            <span title="Flagged (Blocker)">
              <Flag className="h-3.5 w-3.5 text-red-500 fill-red-500" />
            </span>
          )}
        </div>
        {task.dueDate && (
          <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
            <Calendar className="h-2.5 w-2.5" />
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>

      {/* Title */}
      <h4 className="text-xs font-bold text-slate-800 leading-snug tracking-tight pl-5 pr-10">
        {task.title}
      </h4>

      {/* Description */}
      {task.description && (
        <p className="text-[11px] text-slate-500 line-clamp-2 pl-5 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 pl-5">
          {task.labels.map((l) => (
            <span key={l} className={`inline-flex items-center text-[9px] font-semibold border rounded px-1.5 py-0.5 ${labelChip(l, catalogue)}`}>
              {l}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 pl-5 mt-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {task.assigneeId ? (
            <>
              <Avatar name={task.assigneeId.name} size="xs" />
              <span className="text-[10px] text-slate-600 font-bold truncate max-w-[90px]">
                {task.assigneeId.name}
              </span>
            </>
          ) : (
            <span className="text-[10px] font-medium text-slate-400 italic flex items-center gap-1">
              <User className="h-2.5 w-2.5" />
              Unassigned
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {task.subtasks && task.subtasks.length > 0 && (
            <div 
              title="Subtasks progress"
              className="flex items-center gap-1 text-[9px] font-bold text-slate-500 bg-slate-100 border border-slate-200/85 px-1.5 py-0.5 rounded cursor-help"
            >
              <CheckSquare className="h-3 w-3 text-slate-400" />
              <span>
                {task.subtasks.filter(s => s.status === 'DONE' || s.completed).length}/{task.subtasks.length}
              </span>
            </div>
          )}
          {canUpdate && (
            <TaskCardMenu
              task={task}
              projectId={projectId}
              catalogue={catalogue}
              onPatch={(payload) => onUpdateTask(task.id, payload)}
              onDelete={() => onDelete(task.id)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Drag Overlay Card (Preview while dragging) ────────────────────────────────

function DragPreviewCard({ task }: { task: Task }) {
  return (
    <div className="bg-white border border-primary/50 rounded-md p-2.5 shadow-md ring-2 ring-primary/20 flex flex-col gap-1.5 w-72 pointer-events-none">
      <div className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority]} shrink-0`} />
        {task.key && (
          <span className="text-[10px] font-extrabold text-slate-400 font-mono tracking-tight">{task.key}</span>
        )}
        <Badge color={PRIORITY_COLOR[task.priority]} size="xs">{task.priority}</Badge>
      </div>
      <h4 className="text-xs font-bold text-slate-800 leading-snug">{task.title}</h4>
      {task.description && (
        <p className="text-[11px] text-slate-500 line-clamp-2">{task.description}</p>
      )}
    </div>
  );
}

// ─── Column Drop Zone ──────────────────────────────────────────────────────────

interface ColumnProps {
  column: typeof COLUMNS[number];
  tasks: Task[];
  isOver: boolean;
  canUpdate: boolean;
  projectId: string;
  catalogue?: ProjectLabel[];
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onShiftTask: (task: Task, direction: 'left' | 'right') => void;
  onUpdateTask: (taskId: string, payload: Partial<TaskPayload>) => void;
}

function KanbanColumn({
  column,
  tasks,
  isOver,
  canUpdate,
  projectId,
  catalogue = [],
  onAddTask,
  onEditTask,
  onDeleteTask,
  onShiftTask,
  onUpdateTask,
}: ColumnProps) {
  return (
    <div
      className={`flex flex-col rounded-md border-2 p-3.5 h-[calc(100vh-220px)] min-h-[420px] transition-all duration-200 ${
        isOver
          ? `${column.bg} ring-2 ${column.ring} scale-[1.01]`
          : 'bg-slate-50/60 border-slate-200/60'
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-4 select-none">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${column.dot} shrink-0`} />
          <span className={`text-xs font-extrabold uppercase tracking-wider ${column.color}`}>
            {column.label}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              isOver ? 'bg-white/80 text-slate-700 shadow-sm' : 'bg-slate-200/70 text-slate-600'
            } transition-all`}
          >
            {tasks.length}
          </span>
          {isOver && (
            <span className="text-[10px] font-bold text-primary animate-pulse">Drop here</span>
          )}
        </div>
      </div>

      {/* Drop target indicator */}
      {isOver && (
        <div className="mb-3 border-2 border-dashed border-primary/50 rounded-md h-16 flex items-center justify-center bg-primary/5 animate-pulse">
          <span className="text-[11px] font-bold text-primary/70 uppercase tracking-wider">
            Release to move
          </span>
        </div>
      )}

      {/* Task List */}
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 flex flex-col gap-2 overflow-y-auto pr-1 -mr-1">
          {tasks.length === 0 && !isOver ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-slate-400 border-2 border-dashed border-slate-200 rounded-md bg-white/50 min-h-[180px]">
              <FolderDot className="h-6 w-6 text-slate-300 mb-2" />
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Empty</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Drop tasks here</p>
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                canUpdate={canUpdate}
                projectId={projectId}
                catalogue={catalogue}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
                onShift={onShiftTask}
                columnStatus={column.status}
                onUpdateTask={onUpdateTask}
              />
            ))
          )}
        </div>
      </SortableContext>

      {/* Quick Add */}
      {canUpdate && (
        <button
          onClick={() => onAddTask(column.status)}
          className={`w-full mt-4 py-2 border-2 border-dashed rounded-md text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all duration-150 select-none cursor-pointer
            ${isOver
              ? 'border-primary/40 text-primary bg-white/60'
              : 'border-slate-300 text-slate-500 hover:border-primary/50 hover:text-primary bg-white/60 hover:bg-white'
            }`}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Task
        </button>
      )}
    </div>
  );
}

// ─── Main KanbanBoard ──────────────────────────────────────────────────────────

interface KanbanBoardProps {
  tasks: Task[];
  canUpdate: boolean;
  projectId: string;
  catalogue?: ProjectLabel[];
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onShiftTask: (task: Task, direction: 'left' | 'right') => void;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => Promise<void>;
  onUpdateTask: (taskId: string, payload: Partial<TaskPayload>) => void;
}

export function KanbanBoard({
  tasks,
  canUpdate,
  projectId,
  catalogue = [],
  onAddTask,
  onEditTask,
  onDeleteTask,
  onShiftTask,
  onStatusChange,
  onUpdateTask,
}: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // only start drag after moving 8px (prevents accidental drags on click)
      },
    })
  );

  // Group tasks by status
  const boardData: Record<TaskStatus, Task[]> = {
    TODO: [],
    IN_PROGRESS: [],
    IN_REVIEW: [],
    DONE: [],
  };
  tasks.forEach((t) => {
    if (boardData[t.status]) boardData[t.status].push(t);
  });

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    if (!over) {
      setOverColumn(null);
      return;
    }
    // over.id could be a column status (string) or a task id
    const colMatch = COLUMNS.find((c) => c.status === over.id);
    if (colMatch) {
      setOverColumn(colMatch.status);
      return;
    }
    // If over a task, find which column that task is in
    const overTask = tasks.find((t) => t.id === over.id);
    if (overTask) {
      setOverColumn(overTask.status);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { over } = event;
    setActiveTask(null);
    setOverColumn(null);

    if (!over || !activeTask) return;

    // Determine target column
    let targetStatus: TaskStatus | null = null;
    const colMatch = COLUMNS.find((c) => c.status === over.id);
    if (colMatch) {
      targetStatus = colMatch.status;
    } else {
      // Dropped on a card → use that card's column
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) targetStatus = overTask.status;
    }

    if (!targetStatus || targetStatus === activeTask.status) return;

    await onStatusChange(activeTask.id, targetStatus);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => (
          <DroppableColumn key={col.status} id={col.status}>
            <KanbanColumn
              column={col}
              tasks={boardData[col.status]}
              isOver={overColumn === col.status}
              canUpdate={canUpdate}
              projectId={projectId}
              catalogue={catalogue}
              onAddTask={onAddTask}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
              onShiftTask={onShiftTask}
              onUpdateTask={onUpdateTask}
            />
          </DroppableColumn>
        ))}
      </div>

      {/* Drag Overlay — flat preview drop style */}
      <DragOverlay dropAnimation={null}>
        {activeTask && <DragPreviewCard task={activeTask} />}
      </DragOverlay>
    </DndContext>
  );
}

// ─── Droppable Column wrapper ──────────────────────────────────────────────────

import { useDroppable } from '@dnd-kit/core';

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });
  return <div ref={setNodeRef}>{children}</div>;
}
