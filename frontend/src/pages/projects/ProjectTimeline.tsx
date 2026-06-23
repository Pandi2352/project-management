import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Calendar, Flag, Rocket, AlertTriangle } from 'lucide-react';
import type { Task, TaskStatus } from '../../types/tracking';
import type { Release } from '../../services/release.service';
import { formatDate } from '../../utils/format';

interface ProjectTimelineProps {
  tasks: Task[];
  projectId: string;
  releases?: Release[];
}

const STATUS_BAR: Record<TaskStatus, string> = {
  TODO: 'from-blue-400 to-blue-600',
  IN_PROGRESS: 'from-amber-400 to-orange-500',
  IN_REVIEW: 'from-fuchsia-400 to-purple-600',
  DONE: 'from-emerald-400 to-teal-500',
};

const STATUS_DOT: Record<TaskStatus, string> = {
  TODO: 'bg-blue-500',
  IN_PROGRESS: 'bg-amber-500',
  IN_REVIEW: 'bg-fuchsia-500',
  DONE: 'bg-emerald-500',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};

const PRIORITY_RING: Record<string, string> = {
  HIGH: 'ring-red-400',
  MEDIUM: 'ring-amber-300',
  LOW: 'ring-slate-300',
};

const DAY = 24 * 60 * 60 * 1000;

export const ProjectTimeline: React.FC<ProjectTimelineProps> = ({ tasks, releases = [] }) => {
  const [mounted, setMounted] = useState(false);
  const tracksContainerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  // ResizeObserver to track the pixel width of the tracks container dynamically
  useEffect(() => {
    setMounted(true);
    if (!tracksContainerRef.current) return;
    
    const currentContainer = tracksContainerRef.current;
    setContainerWidth(currentContainer.clientWidth);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(currentContainer);

    return () => {
      observer.unobserve(currentContainer);
      observer.disconnect();
    };
  }, []);

  const model = useMemo(() => {
    if (tasks.length === 0) return null;

    // Filter out tasks without a due date to keep the timeline clean or give them a default range
    const rows = tasks.map((t) => {
      const start = t.createdAt ? new Date(t.createdAt).getTime() : Date.now();
      const end = t.dueDate ? new Date(t.dueDate).getTime() : start + 5 * DAY;
      return { 
        task: t, 
        start, 
        end: Math.max(end, start + DAY) 
      };
    });

    const min = Math.min(...rows.map((r) => r.start));
    const max = Math.max(...rows.map((r) => r.end));
    
    // Pad span slightly for visual aesthetics on edges
    const span = Math.max(max - min, DAY);

    rows.sort((a, b) => a.start - b.start);

    // 5 evenly spaced axis ticks
    const ticks = Array.from({ length: 5 }, (_, i) => {
      const ts = min + (span * i) / 4;
      return { 
        left: (i / 4) * 100, 
        label: new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) 
      };
    });

    const now = Date.now();
    const todayLeft = now >= min && now <= max ? ((now - min) / span) * 100 : null;

    return { rows, min, max, span, ticks, todayLeft };
  }, [tasks]);

  // Helper to check if a task is related to the hovered task in the dependency chain
  const isTaskRelated = (taskId: string, targetId: string) => {
    if (taskId === targetId) return true;
    const task = tasks.find(t => t.id === taskId);
    const target = tasks.find(t => t.id === targetId);
    
    // Check if task is a dependency of target
    if (target?.dependencies?.some(d => (typeof d === 'string' ? d === taskId : d.id === taskId))) return true;
    
    // Check if target is a dependency of task
    if (task?.dependencies?.some(d => (typeof d === 'string' ? d === targetId : d.id === targetId))) return true;
    
    return false;
  };

  // Compute Bezier connection curves between dependent tasks
  const dependencyLines = useMemo(() => {
    if (!model || containerWidth === 0) return [];
    
    const lines: {
      id: string;
      path: string;
      hasConflict: boolean;
      isHighlighted: boolean;
      isDimmed: boolean;
      blockerKey: string;
      blockedKey: string;
    }[] = [];

    model.rows.forEach(({ task: blockedTask, start: startB }, indexB) => {
      if (!blockedTask.dependencies || blockedTask.dependencies.length === 0) return;

      blockedTask.dependencies.forEach((depObj: any) => {
        const depId = typeof depObj === 'string' ? depObj : depObj.id;
        
        // Find blocker task in model rows
        const blockerRowIndex = model.rows.findIndex(r => r.task.id === depId);
        if (blockerRowIndex === -1) return;

        const blockerRow = model.rows[blockerRowIndex];
        const endA = blockerRow.end;

        // Check if there is a scheduling conflict (blocked starts before blocker ends)
        const hasConflict = startB < endA;

        // Calculate positions
        const leftA = ((blockerRow.start - model.min) / model.span) * containerWidth;
        const widthA = Math.max(((blockerRow.end - blockerRow.start) / model.span) * containerWidth, 3);
        const rightA = leftA + widthA;

        const leftB = ((startB - model.min) / model.span) * containerWidth;

        // Row Y coordinates
        // Row height = 28px (h-7) + space-y-2.5 (10px) = 38px. Offset to center is 14px.
        const yA = blockerRowIndex * 38 + 14;
        const yB = indexB * 38 + 14;

        // Draw Bezier connection: Start from end of A, curve to start of B
        // Draw standard step/bezier curve path:
        const x1 = rightA;
        const y1 = yA;
        const x2 = leftB;
        const y2 = yB;

        const midX = (x1 + x2) / 2;
        const path = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

        // Highlight line if either of the tasks is hovered
        const isHighlighted = hoveredTaskId !== null && 
          (blockedTask.id === hoveredTaskId || depId === hoveredTaskId);
        
        // Dim line if another task is hovered and this line is not related
        const isDimmed = hoveredTaskId !== null && !isHighlighted;

        lines.push({
          id: `${depId}-${blockedTask.id}`,
          path,
          hasConflict,
          isHighlighted,
          isDimmed,
          blockerKey: blockerRow.task.key || 'Blocker',
          blockedKey: blockedTask.key || 'Blocked',
        });
      });
    });

    return lines;
  }, [model, containerWidth, hoveredTaskId]);

  // Compute release markers
  const releaseMarkers = useMemo(() => {
    if (!model || releases.length === 0) return [];
    
    return releases
      .filter(r => r.releaseDate)
      .map(r => {
        const time = new Date(r.releaseDate!).getTime();
        const left = ((time - model.min) / model.span) * 100;
        return {
          release: r,
          left,
          isInRange: left >= 0 && left <= 100
        };
      })
      .filter(m => m.isInRange);
  }, [model, releases]);

  return (
    <div className="bg-white border border-slate-200 rounded-md p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3 select-none">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Project Gantt Schedule</h3>
            <p className="text-[11px] text-slate-400">Interactive timeline with dependency linking and version milestones</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* Timeline legend */}
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Legend:</span>
            <div className="flex items-center gap-1.5 ml-1">
              <span className="h-1.5 w-6 rounded bg-indigo-500" />
              <span className="text-slate-500 font-semibold lowercase">Dependency Link</span>
            </div>
            <div className="flex items-center gap-1.5 ml-2">
              <span className="h-1.5 w-6 rounded bg-red-500" />
              <span className="text-slate-500 font-semibold lowercase">Schedule Conflict</span>
            </div>
          </div>
        </div>
      </div>

      {!model ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-slate-200 rounded bg-slate-50/20 select-none">
          <Calendar className="h-9 w-9 text-slate-350 mb-2" />
          <p className="text-xs font-black text-slate-500 uppercase tracking-widest">No timeline tasks</p>
          <p className="text-[11px] text-slate-400 mt-1 max-w-[260px] leading-relaxed">
            Create tasks with start and due dates in your project board to visualize scheduling.
          </p>
        </div>
      ) : (
        <div className="flex">
          {/* Fixed labels column */}
          <div className="w-48 shrink-0 pr-3 border-r border-slate-100">
            <div className="h-8 mb-3" /> {/* aligns with time axis */}
            <div className="space-y-2.5 select-none">
              {model.rows.map(({ task }) => {
                const isDimmed = hoveredTaskId !== null && !isTaskRelated(task.id, hoveredTaskId);
                const hasRelease = task.releaseId;
                
                return (
                  <div 
                    key={task.id} 
                    className="h-7 flex items-center justify-between min-w-0 transition-opacity duration-300"
                    style={{ opacity: isDimmed ? 0.35 : 1.0 }}
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${STATUS_DOT[task.status]}`} />
                      <span className="truncate text-[11px] font-bold text-slate-700 hover:text-indigo-600 transition-colors" title={task.title}>
                        {task.title}
                      </span>
                    </div>
                    {hasRelease && (
                      <span 
                        title={`Target Release: ${typeof task.releaseId === 'string' ? 'Release' : task.releaseId.name}`}
                        className="shrink-0 flex items-center justify-center p-0.5 rounded bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition"
                      >
                        <Rocket className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scrollable Gantt Chart Track */}
          <div className="relative flex-1 pl-3 overflow-x-auto min-w-0" ref={tracksContainerRef}>
            {/* SVG Overlay for drawing connections */}
            {containerWidth > 0 && (
              <svg className="absolute top-[2.75rem] left-3 pointer-events-none w-full h-full z-0 overflow-visible">
                <defs>
                  {/* Arrowhead markers */}
                  <marker
                    id="arrow-indigo"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 7 5 L 0 8.5 z" fill="#6366f1" />
                  </marker>
                  <marker
                    id="arrow-red"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 7 5 L 0 8.5 z" fill="#ef4444" />
                  </marker>
                </defs>

                {/* Draw connections */}
                {dependencyLines.map((line) => (
                  <g key={line.id}>
                    <path
                      d={line.path}
                      fill="none"
                      stroke={line.hasConflict ? '#ef4444' : '#6366f1'}
                      strokeWidth={line.isHighlighted ? 2.5 : 1.25}
                      strokeDasharray={line.hasConflict ? '4,4' : undefined}
                      markerEnd={`url(#${line.hasConflict ? 'arrow-red' : 'arrow-indigo'})`}
                      className="transition-all duration-300"
                      style={{
                        opacity: line.isHighlighted ? 1.0 : line.isDimmed ? 0.15 : 0.6,
                      }}
                    />
                    {line.isHighlighted && (
                      <rect
                        x={(parseFloat(line.path.split(' ')[1]) + parseFloat(line.path.split(' ')[6])) / 2 - 40}
                        y={(parseFloat(line.path.split(' ')[2]) + parseFloat(line.path.split(' ')[7])) / 2 - 8}
                        width="80"
                        height="16"
                        rx="4"
                        fill={line.hasConflict ? '#fef2f2' : '#f5f3ff'}
                        stroke={line.hasConflict ? '#fca5a5' : '#c7d2fe'}
                        strokeWidth="1"
                        style={{ opacity: 0.95 }}
                      />
                    )}
                    {line.isHighlighted && (
                      <text
                        x={(parseFloat(line.path.split(' ')[1]) + parseFloat(line.path.split(' ')[6])) / 2}
                        y={(parseFloat(line.path.split(' ')[2]) + parseFloat(line.path.split(' ')[7])) / 2 + 3}
                        textAnchor="middle"
                        fill={line.hasConflict ? '#ef4444' : '#6366f1'}
                        fontSize="8px"
                        fontWeight="bold"
                      >
                        {line.hasConflict ? 'Conflict ⚠️' : 'Blocked By'}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            )}

            {/* Time Axis */}
            <div className="relative h-8 mb-3 border-b border-slate-100 select-none">
              {model.ticks.map((tk, i) => (
                <span
                  key={i}
                  className="absolute bottom-1.5 -translate-x-1/2 text-[9px] font-black uppercase tracking-wider text-slate-400 font-mono whitespace-nowrap"
                  style={{ left: `${tk.left}%` }}
                >
                  {tk.label}
                </span>
              ))}
            </div>

            {/* Release Milestone Markers (Vertical dashed lines) */}
            {releaseMarkers.map(({ release, left }) => (
              <div
                key={release.id}
                className="absolute w-px border-l border-dashed border-indigo-400 z-10 pointer-events-none group"
                style={{ left: `${left}%`, top: '2.75rem', bottom: 0 }}
              >
                {/* Milestone Flag Icon at the top */}
                <div 
                  className="absolute -top-7 -translate-x-1/2 pointer-events-auto flex items-center gap-1 rounded bg-indigo-600 text-white px-1.5 py-0.5 text-[9px] font-extrabold shadow-sm select-none"
                  title={`Version: ${release.name} Release Date: ${formatDate(release.releaseDate!)}`}
                >
                  <Rocket className="h-2.5 w-2.5 shrink-0" />
                  {release.name}
                </div>
              </div>
            ))}

            {/* Today marker over Gantt bars */}
            {model.todayLeft !== null && (
              <div
                className="absolute w-px bg-rose-400 z-10 pointer-events-none"
                style={{ left: `${model.todayLeft}%`, top: '2.75rem', bottom: 0 }}
              >
                <span className="absolute -top-3.5 -translate-x-1/2 rounded bg-rose-500 px-1 py-0.5 text-[8px] font-black uppercase text-white tracking-widest shadow-sm">
                  Today
                </span>
              </div>
            )}

            {/* Gantt Bar Rows */}
            <div className="space-y-2.5">
              {model.rows.map(({ task, start, end }) => {
                const left = ((start - model.min) / model.span) * 100;
                const width = Math.max(((end - start) / model.span) * 100, 3);
                
                // Dim row if another task is hovered and this one isn't related
                const isDimmed = hoveredTaskId !== null && !isTaskRelated(task.id, hoveredTaskId);

                return (
                  <div 
                    key={task.id} 
                    className="relative h-7 rounded bg-slate-50 border border-slate-100/50 hover:bg-slate-100/50 transition-all duration-300"
                    style={{ opacity: isDimmed ? 0.35 : 1.0 }}
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() => setHoveredTaskId(null)}
                  >
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 h-5 rounded-md bg-gradient-to-r ${STATUS_BAR[task.status]} flex items-center px-2.5 shadow-sm ring-1 ${PRIORITY_RING[task.priority] ?? 'ring-transparent'} transition-all duration-700 ease-out`}
                      style={{ left: `${left}%`, width: mounted ? `${width}%` : '0%' }}
                      title={`${task.title} (${STATUS_LABEL[task.status]})`}
                    >
                      {task.priority === 'HIGH' && (
                        <Flag className="h-2.5 w-2.5 text-white/95 mr-1 shrink-0 fill-white/80" />
                      )}
                      <span className="truncate text-[9px] font-black uppercase tracking-wider text-white/95">
                        {task.key || STATUS_LABEL[task.status]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      
      {/* Schedule conflicts informational panel */}
      {model && dependencyLines.some(l => l.hasConflict) && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/30 p-4 mt-4">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider">Schedule Conflicts Detected</h4>
            <p className="text-xs text-red-700 mt-1 leading-relaxed">
              One or more tasks are scheduled to start before the tasks they depend on (blockers) finish. Look for the red dashed connection lines on the Gantt track to adjust dates.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
