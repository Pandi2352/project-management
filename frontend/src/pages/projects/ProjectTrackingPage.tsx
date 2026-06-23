import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutGrid,
  List,
  CalendarDays,
  BarChart3,
  Bug as BugIcon,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Settings,
  CheckSquare,
  Edit2,
  ThumbsUp,
  CornerUpLeft,
  SmilePlus,
  Link2
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Drawer } from '../../components/common/Drawer';
import { Modal } from '../../components/common/Modal';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ProjectTimeline } from './ProjectTimeline';
import { ProjectSummary } from './ProjectSummary';
import { useProject, useUpdateProject, useDeleteProject } from '../../hooks/useProjects';
import { ProjectDetailDrawer } from './ProjectDetailDrawer';
import { BacklogTab } from './BacklogTab';
import { SprintsTab } from './SprintsTab';
import { useSprints } from '../../hooks/useBacklog';
import { useReleases } from '../../hooks/useReleases';
import { KanbanBoard } from './KanbanBoard';
import { ReleasesTab } from './ReleasesTab';
import { RotateCcw, Archive, Rocket } from 'lucide-react';
import {
  useTasks,
  useArchivedTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useBugs,
  useCreateBug,
  useUpdateBug,
  useDeleteBug
} from '../../hooks/useTracking';
import { userService } from '../../services/user.service';
import { useTeams } from '../../hooks/useTeams';
import type { Task, TaskStatus, TaskPriority, TaskPayload, Bug, BugStatus, BugSeverity } from '../../types/tracking';
import { getApiErrorMessage } from '../../services/apiClient';
import { formatDate } from '../../utils/format';

const wallpaperStyles: Record<string, string> = {
  default: 'bg-[#fafafa]',
  ocean: 'bg-gradient-to-br from-sky-50/70 via-blue-50/50 to-indigo-100/30',
  sunset: 'bg-gradient-to-br from-amber-50/60 via-rose-50/60 to-purple-100/40',
  forest: 'bg-gradient-to-br from-emerald-50/50 via-teal-50/40 to-slate-100/40',
  nebula: 'bg-gradient-to-br from-purple-50/60 via-indigo-50/50 to-fuchsia-100/40',
  beach: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80')]",
  mountain: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80')]",
  starry: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1200&q=80')]",
  aurora: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1483347756191-4a3e26f4daf3?auto=format&fit=crop&w=1200&q=80')]",
  canyon: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80')]",
  desert: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80')]",
  city: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80')]",
  woodland: "bg-cover bg-center bg-[url('https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80')]",
};

type TabType = 'backlog' | 'sprints' | 'board' | 'list' | 'timeline' | 'summary' | 'bugs' | 'releases';

export const ProjectTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { user: currentUser, hasPermission } = useAuth();
  const { joinProject, leaveProject } = useSocket();

  // Subscribe to this project's realtime room for live board/bug updates.
  useEffect(() => {
    if (!id) return;
    joinProject(id);
    return () => leaveProject(id);
  }, [id, joinProject, leaveProject]);

  const canUpdate = hasPermission('project:update');
  const canDelete = hasPermission('project:delete');

  const [activeTab, setActiveTab] = useState<TabType>('board');
  const [boardSprintId, setBoardSprintId] = useState<string>('active');

  // Multi-tab states for Task Details Drawer
  const [drawerTab, setDrawerTab] = useState<'details' | 'subtasks' | 'activity'>('details');
  const [activityTab, setActivityTab] = useState<'comments' | 'workLog' | 'history'>('comments');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [commentText, setCommentText] = useState('');
  const [logMinutes, setLogMinutes] = useState<number>(15);
  const [logDesc, setLogDesc] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [replyingCommentId, setReplyingCommentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editingReplyText, setEditingReplyText] = useState('');
  const [activeReactionCommentId, setActiveReactionCommentId] = useState<string | null>(null);
  const [activeReactionReplyId, setActiveReactionReplyId] = useState<string | null>(null);

  // Refs for comment and reply textareas to manage cursor positioning
  const commentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editCommentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editReplyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  // Mentions Autocomplete State
  const [mentionState, setMentionState] = useState<{
    target: 'new-comment' | 'new-reply' | 'edit-comment' | 'edit-reply' | null;
    targetId: string | null;
    search: string;
    triggerIdx: number;
  }>({
    target: null,
    targetId: null,
    search: '',
    triggerIdx: -1
  });
  const [selectedMentionUserIndex, setSelectedMentionUserIndex] = useState(0);
  const [mentionPortalCoords, setMentionPortalCoords] = useState<{
    top: number;
    left: number;
    width: number;
    direction: 'up' | 'down';
  }>({ top: 0, left: 0, width: 0, direction: 'up' });

  // Close suggestions on scroll to prevent floating detached menu
  useEffect(() => {
    if (!mentionState.target) return;
    const handleScroll = (e: Event) => {
      // If scroll target is inside the dropdown list portal, do not close!
      if (portalRef.current && portalRef.current.contains(e.target as Node)) {
        return;
      }
      setMentionState({ target: null, targetId: null, search: '', triggerIdx: -1 });
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [mentionState.target]);

  // Fullscreen state & ref
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Project Settings Drawer state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const updateProjectMutation = useUpdateProject();
  const deleteProjectMutation = useDeleteProject();

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        toast.error(`Error entering full screen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Sync fullscreen change (e.g. if user presses ESC key)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleUpdateProject = async (updated: any) => {
    try {
      await updateProjectMutation.mutateAsync({
        id: updated.id,
        payload: {
          name: updated.name,
          client: updated.client,
          email: updated.email,
          phone: updated.phone,
          status: updated.status,
          assignee: updated.assignee
            ? { id: updated.assignee.id, name: updated.assignee.name, email: updated.assignee.email }
            : null,
          teamLead: updated.teamLead
            ? { id: updated.teamLead.id, name: updated.teamLead.name, email: updated.teamLead.email }
            : null,
          developers: updated.developers
            ? updated.developers.map((d: any) => ({ id: d.id, name: d.name, email: d.email }))
            : [],
          wallpaper: updated.wallpaper ?? 'default',
          budget: updated.budget,
          notes: updated.notes,
        },
      });
      toast.success('Project updated successfully');
    } catch (err) {
      toast.error('Failed to update project settings');
      throw err;
    }
  };

  const handleDeleteProject = async (p: any) => {
    if (window.confirm(`Are you sure you want to delete project ${p.key}?`)) {
      try {
        await deleteProjectMutation.mutateAsync(p.id);
        toast.success('Project deleted');
        navigate('/projects');
      } catch (err) {
        toast.error('Failed to delete project');
      }
    }
  };

  // Fetch current project info
  const { data: project, isLoading: isProjectLoading, isError: isProjectError } = useProject(id || null);

  // Fetch project tasks & bugs
  const { data: tasks = [] } = useTasks(id || '');
  const { data: bugs = [] } = useBugs(id || '');
  // Archived tasks (viewable via the Archived modal)
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const { data: archivedTasks = [] } = useArchivedTasks(id || '');

  // Sprints (for linking a task directly to a sprint)
  const { data: sprints = [] } = useSprints(id || '');
  const { data: releases = [] } = useReleases(id || null);

  const sprintSelectOptions = useMemo(() => {
    return [
      { value: '', label: 'Backlog (No Sprint)' },
      ...sprints.filter(s => s.status !== 'COMPLETED').map((s) => ({
        value: s.id,
        label: s.name,
      })),
    ];
  }, [sprints]);

  const releaseSelectOptions = useMemo(() => {
    return [
      { value: '', label: 'No Version' },
      ...releases.map((r) => ({
        value: r.id,
        label: r.name,
      })),
    ];
  }, [releases]);

  const activeSprint = useMemo(() => sprints.find(s => s.status === 'ACTIVE'), [sprints]);

  const filteredTasksForBoard = useMemo(() => {
    if (boardSprintId === 'active') {
      return tasks.filter(t => t.sprintId === (activeSprint?.id || null) && !t.archived);
    } else if (boardSprintId === 'backlog') {
      return tasks.filter(t => !t.sprintId && !t.archived);
    } else if (boardSprintId === 'all') {
      return tasks.filter(t => !t.archived);
    } else if (boardSprintId) {
      return tasks.filter(t => t.sprintId === boardSprintId && !t.archived);
    }
    return tasks.filter(t => !t.archived);
  }, [tasks, boardSprintId, activeSprint]);

  // Mutations
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();
  const createBugMutation = useCreateBug();
  const updateBugMutation = useUpdateBug();
  const deleteBugMutation = useDeleteBug();

  // Fetch assignable users for dropdowns
  const { data: usersData } = useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: () => userService.list({ page: 1, limit: 200, status: 'ACTIVE' }),
  });
  const assignableUsers = useMemo(() => usersData?.items ?? [], [usersData]);
  const { data: teams } = useTeams();

  // Drawer States
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskFormTitle, setTaskFormTitle] = useState('');
  const [taskFormDescription, setTaskFormDescription] = useState('');
  const [taskFormStatus, setTaskFormStatus] = useState<TaskStatus>('TODO');
  const [taskFormPriority, setTaskFormPriority] = useState<TaskPriority>('MEDIUM');
  const [taskFormAssignee, setTaskFormAssignee] = useState('');
  const [taskFormSprint, setTaskFormSprint] = useState('');
  const [taskFormDueDate, setTaskFormDueDate] = useState('');
  const [taskFormCustomFields, setTaskFormCustomFields] = useState<Record<string, string>>({});
  const [taskFormDependencies, setTaskFormDependencies] = useState<string[]>([]);
  const [taskFormReleaseId, setTaskFormReleaseId] = useState('');
  const [taskErrors, setTaskErrors] = useState<Record<string, string>>({});

  const [isBugDrawerOpen, setIsBugDrawerOpen] = useState(false);
  const [editingBug, setEditingBug] = useState<Bug | null>(null);
  const [bugFormTitle, setBugFormTitle] = useState('');
  const [bugFormDescription, setBugFormDescription] = useState('');
  const [bugFormStatus, setBugFormStatus] = useState<BugStatus>('OPEN');
  const [bugFormSeverity, setBugFormSeverity] = useState<BugSeverity>('MEDIUM');
  const [bugFormAssignee, setBugFormAssignee] = useState('');
  const [bugErrors, setBugErrors] = useState<Record<string, string>>({});

  // Delete confirmations
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null);
  const [bugToDeleteId, setBugToDeleteId] = useState<string | null>(null);

  // Project members list (PM/assignee, team lead, and developers)
  const projectMembers = useMemo(() => {
    if (!project) return [];
    const membersMap = new Map<string, { id: string; name: string; email: string }>();

    if (project.assignee) {
      membersMap.set(project.assignee.id, project.assignee);
    }
    if (project.teamLead) {
      membersMap.set(project.teamLead.id, project.teamLead);
    }
    if (project.developers && Array.isArray(project.developers)) {
      project.developers.forEach((dev) => {
        if (dev) membersMap.set(dev.id, dev);
      });
    }

    return Array.from(membersMap.values());
  }, [project]);

  // Users options for select (restricted to members assigned to this project)
  const userSelectOptions = useMemo(() => {
    return [
      { value: '', label: 'Unassigned' },
      ...projectMembers.map((m) => ({
        value: m.id,
        label: m.name,
        avatarName: m.name,
      })),
    ];
  }, [projectMembers]);


  // ----------------------------------------------------
  // Task Handlers
  // ----------------------------------------------------
  const handleOpenCreateTask = (initialStatus: TaskStatus = 'TODO', initialSprintId: string | null = null) => {
    setEditingTask(null);
    setDrawerTab('details');
    setActivityTab('comments');
    setNewSubtaskTitle('');
    setCommentText('');
    setLogMinutes(15);
    setLogDesc('');
    setTaskFormTitle('');
    setTaskFormDescription('');
    setTaskFormStatus(initialStatus);
    setTaskFormPriority('MEDIUM');
    setTaskFormAssignee('');
    setTaskFormSprint(initialSprintId || '');
    setTaskFormDueDate('');
    setTaskFormCustomFields({});
    setTaskFormDependencies([]);
    setTaskFormReleaseId('');
    setTaskErrors({});
    setIsTaskDrawerOpen(true);
  };

  const handleOpenEditTask = (task: Task, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingTask(task);
    setDrawerTab('details');
    setActivityTab('comments');
    setNewSubtaskTitle('');
    setCommentText('');
    setLogMinutes(15);
    setLogDesc('');
    setTaskFormTitle(task.title);
    setTaskFormDescription(task.description || '');
    setTaskFormStatus(task.status);
    setTaskFormPriority(task.priority);
    setTaskFormAssignee(task.assigneeId?.id || '');
    setTaskFormSprint(task.sprintId || '');
    setTaskFormDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setTaskFormCustomFields(
      (task.customFields as Record<string, string>) ?? {},
    );
    setTaskFormDependencies(task.dependencies ? task.dependencies.map((d: any) => typeof d === 'string' ? d : d.id) : []);
    setTaskFormReleaseId(task.releaseId ? (typeof task.releaseId === 'string' ? task.releaseId : task.releaseId.id || task.releaseId._id || '') : '');
    setTaskErrors({});
    setIsTaskDrawerOpen(true);
  };

  const activeEditingTask = useMemo(() => {
    if (!editingTask) return null;
    return tasks.find((t) => t.id === editingTask.id) || editingTask;
  }, [tasks, editingTask]);

  const logTaskHistory = async (task: Task, action: string) => {
    if (!currentUser) return;
    const historyEntry = {
      userId: currentUser.id,
      userName: currentUser.name,
      action,
      createdAt: new Date().toISOString(),
    };
    const currentHistory = task.history ?? [];
    await updateTaskMutation.mutateAsync({
      id: task.id,
      payload: { history: [...currentHistory, historyEntry] },
      projectId: id!,
    });
  };

  const mapCommentsToPayload = (coms: any[]) => {
    return coms.map((c) => ({
      id: c.id,
      userId: c.userId,
      userName: c.userName,
      text: c.text,
      createdAt: c.createdAt,
      editedAt: c.editedAt || null,
      replies: (c.replies ?? []).map((r: any) => ({
        id: r.id,
        userId: r.userId,
        userName: r.userName,
        text: r.text,
        createdAt: r.createdAt,
        editedAt: r.editedAt || null,
      })),
      reactions: (c.reactions ?? []).map((react: any) => ({
        emoji: react.emoji,
        userIds: react.userIds ?? [],
      })),
    }));
  };

  const handleToggleReaction = async (commentId: string, emoji: string) => {
    if (!currentUser || !activeEditingTask) return;
    const updatedComments = (activeEditingTask.comments ?? []).map((c) => {
      if (c.id !== commentId) return c;

      const currentReactions = c.reactions ?? [];
      const existingReactIndex = currentReactions.findIndex((react: any) => react.emoji === emoji);
      let updatedReactions = [...currentReactions];

      if (existingReactIndex > -1) {
        const react = currentReactions[existingReactIndex];
        const userIndex = react.userIds.indexOf(currentUser.id);
        let updatedUserIds = [...react.userIds];
        if (userIndex > -1) {
          updatedUserIds.splice(userIndex, 1);
        } else {
          updatedUserIds.push(currentUser.id);
        }

        if (updatedUserIds.length === 0) {
          updatedReactions.splice(existingReactIndex, 1);
        } else {
          updatedReactions[existingReactIndex] = { ...react, userIds: updatedUserIds };
        }
      } else {
        updatedReactions.push({ emoji, userIds: [currentUser.id] });
      }
      return { ...c, reactions: updatedReactions };
    });

    try {
      await updateTaskMutation.mutateAsync({
        id: activeEditingTask.id,
        payload: { comments: mapCommentsToPayload(updatedComments) },
        projectId: id!,
      });
      setActiveReactionCommentId(null);
      setActiveReactionReplyId(null);
    } catch (err) {
      toast.error('Failed to update reaction');
    }
  };

  const filteredMentionUsers = useMemo(() => {
    if (!mentionState.target) return [];
    const searchLower = mentionState.search.toLowerCase();
    return assignableUsers.filter((u: any) => u.name.toLowerCase().includes(searchLower));
  }, [mentionState.target, mentionState.search, assignableUsers]);

  const handleTextareaChange = (
    val: string,
    target: 'new-comment' | 'new-reply' | 'edit-comment' | 'edit-reply',
    targetId: string | null,
    selectionStart: number,
    setText: (s: string) => void,
    textareaEl: HTMLTextAreaElement
  ) => {
    setText(val);

    const textBeforeCursor = val.slice(0, selectionStart);
    const lastAtIdx = textBeforeCursor.lastIndexOf('@');

    if (lastAtIdx !== -1) {
      const textAfterAt = textBeforeCursor.slice(lastAtIdx + 1);
      if (!/\s/.test(textAfterAt)) {
        // Measure viewport space to decide direction
        const rect = textareaEl.getBoundingClientRect();
        const direction = rect.top < 220 ? 'down' : 'up';

        setMentionPortalCoords({
          left: rect.left + window.scrollX,
          width: rect.width,
          direction,
          top: direction === 'up'
            ? rect.top + window.scrollY - 6
            : rect.top + rect.height + window.scrollY + 6
        });

        setMentionState({
          target,
          targetId,
          search: textAfterAt,
          triggerIdx: lastAtIdx
        });
        setSelectedMentionUserIndex(0);
        return;
      }
    }

    setMentionState({ target: null, targetId: null, search: '', triggerIdx: -1 });
  };

  const selectMentionUser = (
    user: any,
    _target: 'new-comment' | 'new-reply' | 'edit-comment' | 'edit-reply',
    _targetId: string | null,
    triggerIdx: number,
    text: string,
    setText: (s: string) => void,
    textareaEl: HTMLTextAreaElement | null
  ) => {
    const textBeforeAt = text.slice(0, triggerIdx);
    const textAfterCursor = text.slice(textareaEl?.selectionStart ?? text.length);
    const insertedText = `@${user.name} `;
    const newText = textBeforeAt + insertedText + textAfterCursor;

    setText(newText);
    setMentionState({ target: null, targetId: null, search: '', triggerIdx: -1 });

    if (textareaEl) {
      setTimeout(() => {
        textareaEl.focus();
        const cursorPosition = triggerIdx + insertedText.length;
        textareaEl.setSelectionRange(cursorPosition, cursorPosition);
      }, 0);
    }
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    filteredUsers: any[],
    target: 'new-comment' | 'new-reply' | 'edit-comment' | 'edit-reply',
    targetId: string | null,
    triggerIdx: number,
    text: string,
    setText: (s: string) => void
  ) => {
    if (mentionState.target !== target || mentionState.targetId !== targetId || filteredUsers.length === 0) {
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedMentionUserIndex((prev) => (prev + 1) % filteredUsers.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedMentionUserIndex((prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const user = filteredUsers[selectedMentionUserIndex];
      selectMentionUser(user, target, targetId, triggerIdx, text, setText, e.currentTarget);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setMentionState({ target: null, targetId: null, search: '', triggerIdx: -1 });
    }
  };

  const renderTextWithMentions = (text: string, users: any[]) => {
    if (!text) return null;

    const sortedUsers = [...users].sort((a, b) => b.name.length - a.name.length);
    if (sortedUsers.length === 0) return text;

    const escapeRegex = (s: string) => s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const pattern = sortedUsers.map(u => `@${escapeRegex(u.name)}`).join('|');

    if (!pattern) return text;

    const regex = new RegExp(`(${pattern})`, 'g');
    const parts = text.split(regex);

    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        const name = part.substring(1);
        const user = sortedUsers.find(u => u.name.toLowerCase() === name.toLowerCase());
        if (user) {
          return (
            <span
              key={i}
              className="inline-flex items-center px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-semibold text-[11px] align-baseline mx-0.5 shadow-sm animate-pulse-subtle"
            >
              @{user.name}
            </span>
          );
        }
      }
      return part;
    });
  };

  const handleAddReply = async (commentId: string) => {
    if (!replyText.trim() || !currentUser || !activeEditingTask) return;
    const newReply = {
      id: Math.random().toString(36).substring(2, 9),
      userId: currentUser.id,
      userName: currentUser.name,
      text: replyText.trim(),
      createdAt: new Date().toISOString(),
    };

    const updatedComments = (activeEditingTask.comments ?? []).map((c) => {
      if (c.id !== commentId) return c;
      return {
        ...c,
        replies: [...(c.replies ?? []), newReply],
      };
    });

    try {
      await updateTaskMutation.mutateAsync({
        id: activeEditingTask.id,
        payload: { comments: mapCommentsToPayload(updatedComments) },
        projectId: id!,
      });
      setReplyText('');
      setReplyingCommentId(null);
      toast.success('Reply posted');
    } catch (err) {
      toast.error('Failed to post reply');
    }
  };

  const handleEditComment = async (commentId: string, replyId: string | null, newText: string) => {
    if (!newText.trim() || !activeEditingTask) return;
    const updatedComments = (activeEditingTask.comments ?? []).map((c) => {
      if (c.id !== commentId) return c;

      if (replyId) {
        const updatedReplies = (c.replies ?? []).map((r) => {
          if (r.id !== replyId) return r;
          return {
            ...r,
            text: newText.trim(),
            editedAt: new Date().toISOString(),
          };
        });
        return { ...c, replies: updatedReplies };
      } else {
        return {
          ...c,
          text: newText.trim(),
          editedAt: new Date().toISOString(),
        };
      }
    });

    try {
      await updateTaskMutation.mutateAsync({
        id: activeEditingTask.id,
        payload: { comments: mapCommentsToPayload(updatedComments) },
        projectId: id!,
      });
      setEditingCommentId(null);
      setEditingReplyId(null);
      toast.success('Comment updated');
    } catch (err) {
      toast.error('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId: string, replyId: string | null) => {
    if (!activeEditingTask) return;
    let updatedComments;
    if (replyId) {
      updatedComments = (activeEditingTask.comments ?? []).map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: (c.replies ?? []).filter((r) => r.id !== replyId),
        };
      });
    } else {
      updatedComments = (activeEditingTask.comments ?? []).filter((c) => c.id !== commentId);
    }

    try {
      await updateTaskMutation.mutateAsync({
        id: activeEditingTask.id,
        payload: { comments: mapCommentsToPayload(updatedComments) },
        projectId: id!,
      });
      toast.success('Comment deleted');
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  // Quick inline patch (from the card 3-dot menu) — no drawer.
  const patchTask = (task: Task, payload: Partial<TaskPayload>) => {
    updateTaskMutation.mutate({ id: task.id, payload, projectId: id! });
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskFormTitle.trim()) {
      setTaskErrors({ title: 'Task title is required' });
      return;
    }

    let changes: string[] = [];
    if (editingTask) {
      if (editingTask.status !== taskFormStatus) {
        changes.push(`changed status from "${editingTask.status}" to "${taskFormStatus}"`);
      }
      if (editingTask.priority !== taskFormPriority) {
        changes.push(`changed priority from "${editingTask.priority}" to "${taskFormPriority}"`);
      }
      if (editingTask.title !== taskFormTitle.trim()) {
        changes.push(`renamed title to "${taskFormTitle.trim()}"`);
      }
      if (editingTask.sprintId !== (taskFormSprint || null)) {
        changes.push(`updated sprint assignment`);
      }
      if (editingTask.dueDate !== (taskFormDueDate || null)) {
        changes.push(`updated due date`);
      }
      if (editingTask.description !== taskFormDescription.trim()) {
        changes.push(`updated description`);
      }
      if ((editingTask.assigneeId?.id || '') !== taskFormAssignee) {
        const newAssigneeName = assignableUsers.find(u => u.id === taskFormAssignee)?.name || 'Unassigned';
        changes.push(`assigned task to ${newAssigneeName}`);
      }
    }

    const payload = {
      title: taskFormTitle.trim(),
      description: taskFormDescription.trim(),
      status: taskFormStatus,
      priority: taskFormPriority,
      projectId: id!,
      assigneeId: taskFormAssignee || null,
      sprintId: taskFormSprint || null,
      dueDate: taskFormDueDate || null,
      customFields: taskFormCustomFields,
      dependencies: taskFormDependencies,
      releaseId: taskFormReleaseId || null,
    };

    try {
      if (editingTask) {
        await updateTaskMutation.mutateAsync({
          id: editingTask.id,
          payload,
          projectId: id!,
        });
        if (changes.length > 0 && currentUser) {
          let currentHistory: any[] = editingTask.history ?? [];
          for (const change of changes) {
            currentHistory = [
              ...currentHistory,
              {
                userId: currentUser.id,
                userName: currentUser.name,
                action: change,
                createdAt: new Date().toISOString(),
              },
            ];
          }
          await updateTaskMutation.mutateAsync({
            id: editingTask.id,
            payload: { history: currentHistory },
            projectId: id!,
          });
        }
        toast.success('Task updated successfully');
      } else {
        const created = await createTaskMutation.mutateAsync(payload);
        if (currentUser && created?.id) {
          await updateTaskMutation.mutateAsync({
            id: created.id,
            payload: {
              history: [
                {
                  userId: currentUser.id,
                  userName: currentUser.name,
                  action: 'created the task',
                  createdAt: new Date().toISOString(),
                },
              ],
            },
            projectId: id!,
          });
        }
        toast.success('Task created successfully');
      }
      setIsTaskDrawerOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save task'));
    }
  };

  const handleShiftTask = async (task: Task, direction: 'left' | 'right') => {
    const statuses: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
    const idx = statuses.indexOf(task.status);
    const newIdx = idx + (direction === 'left' ? -1 : 1);
    if (newIdx < 0 || newIdx >= statuses.length) return;
    try {
      await updateTaskMutation.mutateAsync({
        id: task.id,
        payload: { status: statuses[newIdx] },
        projectId: id!,
      });
      toast.success(`Moved to ${statuses[newIdx].replace('_', ' ')}`);
    } catch (err) {
      toast.error('Failed to move task');
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDeleteId) return;
    try {
      await deleteTaskMutation.mutateAsync({ id: taskToDeleteId, projectId: id! });
      toast.success('Task deleted successfully');
      setTaskToDeleteId(null);
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  // ----------------------------------------------------
  // Bug Handlers
  // ----------------------------------------------------
  const handleOpenCreateBug = () => {
    setEditingBug(null);
    setBugFormTitle('');
    setBugFormDescription('');
    setBugFormStatus('OPEN');
    setBugFormSeverity('MEDIUM');
    setBugFormAssignee('');
    setBugErrors({});
    setIsBugDrawerOpen(true);
  };

  const handleOpenEditBug = (bug: Bug, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingBug(bug);
    setBugFormTitle(bug.title);
    setBugFormDescription(bug.description || '');
    setBugFormStatus(bug.status);
    setBugFormSeverity(bug.severity);
    setBugFormAssignee(bug.assigneeId?.id || '');
    setBugErrors({});
    setIsBugDrawerOpen(true);
  };

  const handleSaveBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugFormTitle.trim()) {
      setBugErrors({ title: 'Bug title is required' });
      return;
    }

    const payload = {
      title: bugFormTitle.trim(),
      description: bugFormDescription.trim(),
      status: bugFormStatus,
      severity: bugFormSeverity,
      projectId: id!,
      assigneeId: bugFormAssignee || null,
    };

    try {
      if (editingBug) {
        await updateBugMutation.mutateAsync({
          id: editingBug.id,
          payload,
          projectId: id!,
        });
        toast.success('Bug updated successfully');
      } else {
        await createBugMutation.mutateAsync(payload);
        toast.success('Bug logged successfully');
      }
      setIsBugDrawerOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save bug'));
    }
  };

  const handleDeleteBug = async () => {
    if (!bugToDeleteId) return;
    try {
      await deleteBugMutation.mutateAsync({ id: bugToDeleteId, projectId: id! });
      toast.success('Bug deleted successfully');
      setBugToDeleteId(null);
    } catch (err) {
      toast.error('Failed to delete bug');
    }
  };



  // Priority Styles mapping
  const priorityColor = (p: TaskPriority) => {
    switch (p) {
      case 'HIGH': return 'red';
      case 'MEDIUM': return 'blue';
      case 'LOW': return 'slate';
    }
  };

  // Severity Styles mapping
  const severityColor = (s: BugSeverity) => {
    switch (s) {
      case 'CRITICAL': return 'red';
      case 'HIGH': return 'amber';
      case 'MEDIUM': return 'blue';
      case 'LOW': return 'slate';
    }
  };

  const bugStatusColor = (s: BugStatus) => {
    switch (s) {
      case 'OPEN': return 'blue';
      case 'IN_PROGRESS': return 'amber';
      case 'RESOLVED': return 'indigo';
      case 'CLOSED': return 'slate';
    }
  };

  // ----------------------------------------------------
  // Summary Stats & Charts calculations
  // ----------------------------------------------------
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'DONE').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const openBugs = bugs.filter((b) => b.status !== 'CLOSED' && b.status !== 'RESOLVED').length;

    const todoCount = tasks.filter((t) => t.status === 'TODO').length;
    const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const inReviewCount = tasks.filter((t) => t.status === 'IN_REVIEW').length;

    return { total, completed, progress, openBugs, todoCount, inProgressCount, inReviewCount };
  }, [tasks, bugs]);

  // Loading/Error Views
  if (isProjectLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-32 text-slate-400">
        <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
        <p className="text-sm font-semibold">Loading project tracking data…</p>
      </div>
    );
  }

  if (isProjectError || !project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
        <div className="bg-red-50 text-red-500 p-4 rounded-full mb-4 border border-red-100">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">Project not found</h3>
        <p className="text-sm text-slate-500 max-w-sm mb-6">The project details could not be retrieved. It may have been deleted.</p>
        <Button variant="primary" size="sm" onClick={() => navigate('/projects')} icon={<ArrowLeft className="h-4 w-4" />}>
          Back to Projects
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
        wallpaperStyles[project.wallpaper] || 'bg-[#fafafa]'
      } ${isFullscreen ? 'h-full w-full' : ''}`}
    >
      {/* Pinned header + tabs (do not scroll) */}
      <div className="shrink-0 px-6 pt-5 space-y-4">
      {/* Breadcrumb + project header (compact, single bar) */}
      <div className="bg-white border border-slate-200/80 rounded-md px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => navigate('/projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-primary transition-colors cursor-pointer group shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
              Projects
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-150 rounded px-2 py-0.5 uppercase tracking-wide shrink-0">
              {project.key}
            </span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">{project.name}</h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Client: <span className="font-semibold text-slate-700">{project.client}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
          {/* Premium circular completion ring */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-md h-[38px] px-3.5 flex items-center gap-2.5 select-none">
            <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="transparent"
                  stroke="#e2e8f0"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="transparent"
                  stroke="var(--theme-primary, #6366f1)"
                  strokeWidth="3.5"
                  strokeDasharray={`${stats.progress} ${100 - stats.progress}`}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-[8px] font-extrabold text-slate-800">
                {stats.progress}%
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-0.5">Completion</span>
              <span className="text-[10px] font-bold text-slate-700 leading-none">
                {stats.progress === 100 ? 'Fully Delivered' : 'In Progress'}
              </span>
            </div>
          </div>

          {/* View Full Screen / Exit Full Screen */}
          <Button
            variant="outline"
            size="sm"
            className="h-[38px]"
            icon={isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Full Screen"}
          >
            {isFullscreen ? "Exit Fullscreen" : "Full Screen"}
          </Button>

          {/* Sprint Filter for Board */}
          {activeTab === 'board' && (
            <div className="w-[180px] self-center">
              <Select
                value={boardSprintId}
                options={[
                  { value: 'active', label: 'Active Sprint' },
                  { value: 'backlog', label: 'Backlog (No Sprint)' },
                  { value: 'all', label: 'All Sprints & Backlog' },
                  ...sprints.filter(s => s.status !== 'COMPLETED').map((s) => ({ value: s.id, label: s.name })),
                ]}
                onChange={(val) => setBoardSprintId(val)}
              />
            </div>
          )}

          {/* Archived tasks (board tab) */}
          {activeTab === 'board' && archivedTasks.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-[38px]"
              icon={<Archive className="h-4 w-4" />}
              onClick={() => setIsArchiveOpen(true)}
              title="View archived tasks"
            >
              Archived ({archivedTasks.length})
            </Button>
          )}

          {/* Settings button */}
          {canUpdate && (
            <Button
              variant="outline"
              size="sm"
              className="h-[38px]"
              icon={<Settings className="h-4 w-4" />}
              onClick={() => setIsSettingsOpen(true)}
              title="Project Settings"
            >
              Settings
            </Button>
          )}

          {canUpdate && (
            <Button
              variant="primary"
              size="sm"
              className="h-[38px]"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => (activeTab === 'bugs' ? handleOpenCreateBug() : handleOpenCreateTask())}
            >
              {activeTab === 'bugs' ? 'Log Bug' : 'Add Task'}
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 select-none overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab('backlog')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'backlog'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <List className="h-4 w-4" />
          Backlog
        </button>
        <button
          onClick={() => setActiveTab('sprints')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'sprints'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <CalendarDays className="h-4.5 w-4.5" />
          Sprints
        </button>
        <button
          onClick={() => setActiveTab('board')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'board'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          Task Board
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'list'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <List className="h-4 w-4" />
          Task List
        </button>
        <button
          onClick={() => setActiveTab('timeline')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'timeline'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          Timeline
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'summary'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Summary & Charts
        </button>
        <button
          onClick={() => setActiveTab('bugs')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'bugs'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <BugIcon className="h-4 w-4" />
          Bugs ({bugs.length})
        </button>
        <button
          onClick={() => setActiveTab('releases')}
          className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'releases'
              ? 'border-primary text-primary'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-350'
          }`}
        >
          <Rocket className="h-4 w-4" />
          Releases
        </button>
      </div>
      </div>

      {/* Scrollable content region. On the board (xl) columns scroll
          internally; other tabs scroll here. Header + tabs stay pinned. */}
      <div className={`flex-1 min-h-0 px-6 pb-6 pt-4 ${activeTab === 'board' ? 'overflow-y-auto xl:overflow-hidden' : 'overflow-y-auto'}`}>

      {/* ---------------------------------------------------- */}
      {/* TAB: BACKLOG VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'backlog' && id && (
        <BacklogTab projectId={id} canUpdate={canUpdate} onEditTask={handleOpenEditTask} />
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: SPRINTS VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'sprints' && id && (
        <SprintsTab projectId={id} canUpdate={canUpdate} onEditTask={handleOpenEditTask} />
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: BOARD VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'board' && (
        <KanbanBoard
          tasks={filteredTasksForBoard}
          canUpdate={canUpdate}
          projectId={id!}
          catalogue={project?.labels ?? []}
          onAddTask={handleOpenCreateTask}
          onEditTask={handleOpenEditTask}
          onDeleteTask={setTaskToDeleteId}
          onShiftTask={handleShiftTask}
          onStatusChange={async (taskId, newStatus) => {
            try {
              await updateTaskMutation.mutateAsync({
                id: taskId,
                payload: { status: newStatus },
                projectId: id!,
              });
              toast.success(`Moved to ${newStatus.replace('_', ' ')}`);
            } catch (err) {
              toast.error('Failed to move task');
            }
          }}
          onUpdateTask={async (taskId, payload) => {
            try {
              await updateTaskMutation.mutateAsync({
                id: taskId,
                payload,
                projectId: id!,
              });
            } catch (err) {
              toast.error('Failed to update task');
            }
          }}
        />
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: LIST VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'list' && (
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Task Title</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Status</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Priority</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Assignee</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Due Date</th>
                  {canUpdate && <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white/40">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={canUpdate ? 6 : 5} className="px-6 py-12 text-center text-slate-400 italic">
                      No tasks found. Click "Add Task" to get started.
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr
                      key={task.id}
                      onClick={() => handleOpenEditTask(task)}
                      className="hover:bg-primary-glow/10 transition-colors cursor-pointer duration-150"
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
                          <div className="text-[10px] text-slate-500 truncate max-w-sm font-medium mt-0.5">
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
                        <Badge color={priorityColor(task.priority)}>{task.priority}</Badge>
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        {task.assigneeId ? (
                          <div className="flex items-center gap-1.5">
                            <Avatar name={task.assigneeId.name} size="xs" />
                            <span className="text-xs text-slate-700 font-semibold">{task.assigneeId.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap text-xs text-slate-500 font-semibold">
                        {task.dueDate ? formatDate(task.dueDate) : <span className="text-slate-400 italic font-normal">—</span>}
                      </td>
                      {canUpdate && (
                        <td className="px-4 py-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setTaskToDeleteId(task.id)}
                            className="p-1 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded transition cursor-pointer"
                            title="Delete Task"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: TIMELINE VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'timeline' && <ProjectTimeline tasks={tasks} projectId={id || ''} releases={releases} />}

      {/* ---------------------------------------------------- */}
      {/* TAB: SUMMARY & CHARTS */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'summary' && (
        <ProjectSummary tasks={tasks} bugs={bugs} sprints={sprints} project={project} />
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: BUGS VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'bugs' && (
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Bug Log</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Severity</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Status</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Assignee</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Reported</th>
                  {canUpdate && <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white/40">
                {bugs.length === 0 ? (
                  <tr>
                    <td colSpan={canUpdate ? 6 : 5} className="px-6 py-12 text-center text-slate-400 italic">
                      No bugs logged for this project. Keep it up!
                    </td>
                  </tr>
                ) : (
                  bugs.map((bug) => (
                    <tr
                      key={bug.id}
                      onClick={() => handleOpenEditBug(bug)}
                      className="hover:bg-primary-glow/10 transition-colors cursor-pointer duration-150"
                    >
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <div className="font-bold text-slate-800 text-xs tracking-tight flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${bug.severity === 'CRITICAL' ? 'bg-red-650 animate-ping' : ''}`} />
                          {bug.title}
                        </div>
                        {bug.description && (
                          <div className="text-[10px] text-slate-500 truncate max-w-sm font-medium mt-0.5 ml-3.5">
                            {bug.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <Badge color={severityColor(bug.severity)}>{bug.severity}</Badge>
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <Badge color={bugStatusColor(bug.status)}>{bug.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        {bug.assigneeId ? (
                          <div className="flex items-center gap-1.5">
                            <Avatar name={bug.assigneeId.name} size="xs" />
                            <span className="text-xs text-slate-700 font-semibold">{bug.assigneeId.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-500 font-semibold whitespace-nowrap">
                        {formatDate(bug.createdAt)}
                      </td>
                      {canUpdate && (
                        <td className="px-4 py-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setBugToDeleteId(bug.id)}
                            className="p-1 text-slate-400 hover:text-red-650 hover:bg-red-50 rounded transition cursor-pointer"
                            title="Delete Bug"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB: RELEASES VIEW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'releases' && id && (
        <ReleasesTab projectId={id} canUpdate={canUpdate} />
      )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* TASK DRAWER (CREATE / EDIT) */}
      {/* ---------------------------------------------------- */}
      <Drawer
        isOpen={isTaskDrawerOpen}
        onClose={() => setIsTaskDrawerOpen(false)}
        title={editingTask ? 'Edit Task Details' : 'Create Task'}
      >
        {editingTask && (
          <div className="flex border-b border-slate-200 mb-4 select-none">
            <button
              type="button"
              onClick={() => setDrawerTab('details')}
              className={`flex-1 pb-2 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                drawerTab === 'details'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('subtasks')}
              className={`flex-1 pb-2 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                drawerTab === 'subtasks'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Subtasks ({activeEditingTask?.subtasks?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('activity')}
              className={`flex-1 pb-2 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                drawerTab === 'activity'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Activity
            </button>
          </div>
        )}

        {/* Tab 1: Details */}
        {(!editingTask || drawerTab === 'details') && (
          <form onSubmit={handleSaveTask} className="space-y-4">
            <Input
              label="Task Title *"
              value={taskFormTitle}
              onChange={(e) => {
                setTaskFormTitle(e.target.value);
                setTaskErrors({});
              }}
              error={taskErrors.title}
              placeholder="e.g. Design Landing Page wireframes"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                Description
              </label>
              <textarea
                value={taskFormDescription}
                onChange={(e) => setTaskFormDescription(e.target.value)}
                rows={4}
                placeholder="Outline specific tasks, guidelines, or assets needed..."
                className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Status"
                options={[
                  { value: 'TODO', label: 'To Do' },
                  { value: 'IN_PROGRESS', label: 'In Progress' },
                  { value: 'IN_REVIEW', label: 'In Review' },
                  { value: 'DONE', label: 'Completed' },
                ]}
                value={taskFormStatus}
                onChange={(val) => setTaskFormStatus(val as TaskStatus)}
              />

              <Select
                label="Priority"
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                ]}
                value={taskFormPriority}
                onChange={(val) => setTaskFormPriority(val as TaskPriority)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Assignee"
                options={userSelectOptions}
                value={taskFormAssignee}
                onChange={(val) => setTaskFormAssignee(val)}
                placeholder="Select assignee"
              />

              <Input
                label="Due Date"
                type="date"
                value={taskFormDueDate}
                onChange={(e) => setTaskFormDueDate(e.target.value)}
              />
            </div>

            {/* Sprint assignment (simplified no-epic/story workflow) */}
            <Select
              label="Sprint"
              options={sprintSelectOptions}
              value={taskFormSprint}
              onChange={(val) => setTaskFormSprint(val)}
              placeholder="Backlog (No Sprint)"
            />

            {/* Target Release Version */}
            <Select
              label="Target Release Version"
              options={releaseSelectOptions}
              value={taskFormReleaseId}
              onChange={(val) => setTaskFormReleaseId(val)}
              placeholder="No Target Release"
            />

            {/* Dependencies (Blocked By) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                Blocked By (Dependencies)
              </label>
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-md p-2.5 space-y-1.5 bg-slate-50/40">
                {tasks.filter(t => t.id !== editingTask?.id && !t.archived).length === 0 ? (
                  <div className="text-xs text-slate-400 italic p-1">No other tasks in this project</div>
                ) : (
                  tasks.filter(t => t.id !== editingTask?.id && !t.archived).map(t => {
                    const isChecked = taskFormDependencies.includes(t.id);
                    return (
                      <label key={t.id} className="flex items-start gap-2 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100 p-1 rounded transition-colors">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTaskFormDependencies(prev => [...prev, t.id]);
                            } else {
                              setTaskFormDependencies(prev => prev.filter(id => id !== t.id));
                            }
                          }}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer shrink-0"
                        />
                        <span className="font-semibold text-indigo-500 font-mono shrink-0 select-none">{t.key || '#'}</span>
                        <span className="truncate text-slate-800">{t.title}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Project custom fields */}
            {(project?.customFields ?? []).length > 0 && (
              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Custom fields
                </div>
                {(project?.customFields ?? []).map((field) => {
                  const value = taskFormCustomFields[field.key] ?? '';
                  const setValue = (v: string) =>
                    setTaskFormCustomFields((prev) => ({ ...prev, [field.key]: v }));
                  if (field.type === 'select') {
                    return (
                      <Select
                        key={field.key}
                        label={field.label}
                        options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
                        value={value}
                        onChange={setValue}
                        placeholder={`Select ${field.label}`}
                      />
                    );
                  }
                  if (field.type === 'checkbox') {
                    return (
                      <label key={field.key} className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={value === 'true'}
                          onChange={(e) => setValue(e.target.checked ? 'true' : 'false')}
                          className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                        />
                        {field.label}
                      </label>
                    );
                  }
                  return (
                    <div key={field.key}>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">{field.label}</label>
                      <input
                        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="secondary" size="sm" onClick={() => setIsTaskDrawerOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={createTaskMutation.isPending || updateTaskMutation.isPending}
              >
                {editingTask ? 'Save Changes' : 'Create Task'}
              </Button>
            </div>
          </form>
          )}

        {/* Tab 2: Subtasks */}
        {editingTask && drawerTab === 'subtasks' && activeEditingTask && (() => {
          const mapSubtasksToPayload = (subs: any[]) => {
            return subs.map((s) => ({
              id: s.id,
              title: s.title,
              completed: s.completed,
              status: s.status || 'TODO',
              priority: s.priority || 'MEDIUM',
              assigneeId: s.assigneeId && typeof s.assigneeId === 'object' ? s.assigneeId.id : s.assigneeId,
            }));
          };

          return (
            <div className="space-y-4">
              {(() => {
                const subtasks = activeEditingTask.subtasks ?? [];
                const total = subtasks.length;
                if (total === 0) return null;
                const completed = subtasks.filter(s => s.status === 'DONE' || s.completed).length;
                const percent = Math.round((completed / total) * 100);
                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-3 select-none">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
                      <span>Subtask Progress</span>
                      <span className="text-primary">{completed}/{total} Completed ({percent}%)</span>
                    </div>
                    <div className="w-full bg-slate-250/70 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-primary h-full rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })()}

              <form onSubmit={async (e) => {
                e.preventDefault();
                const title = newSubtaskTitle.trim();
                if (!title) return;
                const currentSubtasks = activeEditingTask.subtasks ?? [];
                const payload = {
                  subtasks: mapSubtasksToPayload([
                    ...currentSubtasks,
                    {
                      title,
                      completed: false,
                      status: 'TODO',
                      priority: 'MEDIUM',
                      assigneeId: null
                    }
                  ])
                };
                try {
                  await updateTaskMutation.mutateAsync({
                    id: activeEditingTask.id,
                    payload,
                    projectId: id!,
                  });
                  await logTaskHistory(activeEditingTask, `added subtask "${title}"`);
                  setNewSubtaskTitle('');
                  toast.success('Subtask added');
                } catch (err) {
                  toast.error('Failed to add subtask');
                }
              }} className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    label="Add Subtask"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Enter subtask title..."
                  />
                </div>
                <Button type="submit" variant="primary" size="md">
                  Add
                </Button>
              </form>


              <div className="space-y-2 max-h-[calc(100vh-310px)] overflow-y-auto pr-1">
                {(activeEditingTask.subtasks ?? []).length === 0 ? (
                  <div className="text-center text-xs text-slate-400 italic py-8">
                    No subtasks created for this task yet.
                  </div>
                ) : (
                  activeEditingTask.subtasks.map((sub, sIdx) => (
                    <div key={sub.id || sIdx} className="flex flex-col gap-2 p-3 border border-slate-200 rounded-md bg-slate-50/50 hover:bg-slate-50">
                      <div className="flex items-center justify-between gap-3">
                        <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1 select-none">
                          <input
                            type="checkbox"
                            checked={sub.status === 'DONE' || sub.completed}
                            onChange={async (e) => {
                              const isDone = e.target.checked;
                              const updatedSubtasks = activeEditingTask.subtasks.map((s, idx) =>
                                idx === sIdx ? { ...s, completed: isDone, status: isDone ? 'DONE' : 'TODO' } : s
                              );
                              try {
                                await updateTaskMutation.mutateAsync({
                                  id: activeEditingTask.id,
                                  payload: { subtasks: mapSubtasksToPayload(updatedSubtasks) },
                                  projectId: id!,
                                });
                                await logTaskHistory(activeEditingTask, `${isDone ? 'completed' : 'uncompleted'} subtask "${sub.title}"`);
                                toast.success(isDone ? 'Subtask completed' : 'Subtask uncompleted');
                              } catch (err) {
                                toast.error('Failed to update subtask');
                              }
                            }}
                            className="rounded border-slate-300 text-primary focus:ring-primary h-3.5 w-3.5"
                          />
                          <span className={`text-xs text-slate-800 truncate ${sub.status === 'DONE' || sub.completed ? 'line-through text-slate-400 font-normal' : 'font-bold'}`}>
                            {sub.title}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            const updatedSubtasks = activeEditingTask.subtasks.filter((_, idx) => idx !== sIdx);
                            try {
                              await updateTaskMutation.mutateAsync({
                                id: activeEditingTask.id,
                                payload: { subtasks: mapSubtasksToPayload(updatedSubtasks) },
                                projectId: id!,
                              });
                              await logTaskHistory(activeEditingTask, `removed subtask "${sub.title}"`);
                              toast.success('Subtask deleted');
                            } catch (err) {
                              toast.error('Failed to delete subtask');
                            }
                          }}
                          className="p-1 rounded hover:bg-red-50 text-slate-405 hover:text-red-550 transition cursor-pointer"
                          title="Delete subtask"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                    {/* Subtask fields grid */}
                    <div className="pl-6 mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Select
                        label="Status"
                        value={sub.status || 'TODO'}
                        options={[
                          { value: 'TODO', label: 'To Do' },
                          { value: 'IN_PROGRESS', label: 'In Progress' },
                          { value: 'IN_REVIEW', label: 'In Review' },
                          { value: 'DONE', label: 'Completed' },
                        ]}
                        onChange={async (newStatus) => {
                          const isDone = newStatus === 'DONE';
                          const updatedSubtasks = activeEditingTask.subtasks.map((s, idx) =>
                            idx === sIdx ? { ...s, status: newStatus, completed: isDone } : s
                          );
                          try {
                            await updateTaskMutation.mutateAsync({
                              id: activeEditingTask.id,
                              payload: { subtasks: mapSubtasksToPayload(updatedSubtasks) },
                              projectId: id!,
                            });
                            toast.success(`Subtask status updated to ${newStatus}`);
                          } catch (err) {
                            toast.error('Failed to update subtask status');
                          }
                        }}
                      />

                      <Select
                        label="Priority"
                        value={sub.priority || 'MEDIUM'}
                        options={[
                          { value: 'LOW', label: 'Low' },
                          { value: 'MEDIUM', label: 'Medium' },
                          { value: 'HIGH', label: 'High' },
                        ]}
                        onChange={async (newPriority) => {
                          const updatedSubtasks = activeEditingTask.subtasks.map((s, idx) =>
                            idx === sIdx ? { ...s, priority: newPriority } : s
                          );
                          try {
                            await updateTaskMutation.mutateAsync({
                              id: activeEditingTask.id,
                              payload: { subtasks: mapSubtasksToPayload(updatedSubtasks) },
                              projectId: id!,
                            });
                            toast.success(`Subtask priority updated to ${newPriority}`);
                          } catch (err) {
                            toast.error('Failed to update subtask priority');
                          }
                        }}
                      />

                      <Select
                        label="Assignee"
                        value={sub.assigneeId?.id || ''}
                        options={userSelectOptions}
                        onChange={async (newAssigneeId) => {
                          const selectedMember = projectMembers.find(m => m.id === newAssigneeId) || null;
                          const updatedSubtasks = activeEditingTask.subtasks.map((s, idx) =>
                            idx === sIdx ? { ...s, assigneeId: selectedMember } : s
                          );
                          try {
                            await updateTaskMutation.mutateAsync({
                              id: activeEditingTask.id,
                              payload: { subtasks: mapSubtasksToPayload(updatedSubtasks) },
                              projectId: id!,
                            });
                            toast.success('Subtask assignee updated');
                          } catch (err) {
                            toast.error('Failed to update subtask assignee');
                          }
                        }}
                      />
                    </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}

        {/* Tab 3: Activity */}
        {editingTask && drawerTab === 'activity' && activeEditingTask && (
          <div className="space-y-4">
            <div className="flex gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 mb-3 select-none">
              <button
                type="button"
                onClick={() => setActivityTab('comments')}
                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all duration-200 cursor-pointer ${
                  activityTab === 'comments'
                    ? 'bg-white text-primary shadow-sm border border-slate-200/85'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
                }`}
              >
                Comments ({activeEditingTask?.comments?.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActivityTab('workLog')}
                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all duration-200 cursor-pointer ${
                  activityTab === 'workLog'
                    ? 'bg-white text-primary shadow-sm border border-slate-200/85'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
                }`}
              >
                Work Log
              </button>
              <button
                type="button"
                onClick={() => setActivityTab('history')}
                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all duration-200 cursor-pointer ${
                  activityTab === 'history'
                    ? 'bg-white text-primary shadow-sm border border-slate-200/85'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-white/60'
                }`}
              >
                History
              </button>
            </div>

            {/* Sub-tab Content: Comments */}
            {activityTab === 'comments' && (
              <div className="space-y-4">
                <div className="flex flex-col gap-2 relative">
                  <textarea
                    ref={commentTextareaRef}
                    value={commentText}
                    onChange={(e) => handleTextareaChange(e.target.value, 'new-comment', null, e.target.selectionStart, setCommentText, e.target)}
                    onKeyDown={(e) => handleTextareaKeyDown(e, filteredMentionUsers, 'new-comment', null, mentionState.triggerIdx, commentText, setCommentText)}
                    placeholder="Write a comment... (use @ to mention team members)"
                    rows={3}
                    className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={async () => {
                        const text = commentText.trim();
                        if (!text || !currentUser) return;
                        const newComment = {
                          userId: currentUser.id,
                          userName: currentUser.name,
                          text,
                          createdAt: new Date().toISOString(),
                        };
                        const currentComments = activeEditingTask.comments ?? [];
                        const currentHistory = activeEditingTask.history ?? [];
                        const historyEntry = {
                          userId: currentUser.id,
                          userName: currentUser.name,
                          action: `commented: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`,
                          createdAt: new Date().toISOString(),
                        };
                        try {
                          await updateTaskMutation.mutateAsync({
                            id: activeEditingTask.id,
                            payload: {
                              comments: [...currentComments, newComment],
                              history: [...currentHistory, historyEntry],
                            },
                            projectId: id!,
                          });
                          setCommentText('');
                          toast.success('Comment posted');
                        } catch (err) {
                          toast.error('Failed to post comment');
                        }
                      }}
                      variant="primary"
                      size="sm"
                    >
                      Comment
                    </Button>
                  </div>
                </div>

                <div className="space-y-3.5 max-h-[calc(100vh-350px)] overflow-y-auto pr-1">
                  {(activeEditingTask.comments ?? []).length === 0 ? (
                    <div className="text-center text-xs text-slate-400 italic py-8">
                      No comments posted yet.
                    </div>
                  ) : (
                    (activeEditingTask.comments ?? []).slice().reverse().map((c, idx) => {
                      const isEditingComment = editingCommentId === c.id;
                      return (
                        <div key={c.id || idx} className="flex gap-3 items-start p-3.5 border border-slate-100 rounded-xl bg-slate-50/40 hover:bg-slate-50/70 transition-all">
                          <Avatar name={c.userName} size="sm" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800">{c.userName}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(c.text);
                                    toast.success('Comment text copied to clipboard!');
                                  }}
                                  title="Copy comment text"
                                  className="text-slate-400 hover:text-primary transition cursor-pointer p-0.5 rounded hover:bg-slate-100"
                                >
                                  <Link2 className="h-3 w-3 stroke-[2.3]" />
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold select-none">
                                {c.editedAt && <span>(edited)</span>}
                                <span>{formatDate(c.createdAt)}</span>
                              </div>
                            </div>

                            {isEditingComment ? (
                              <div className="mt-1.5 flex flex-col gap-2 relative">
                                <textarea
                                  ref={editCommentTextareaRef}
                                  value={editingCommentText}
                                  onChange={(e) => handleTextareaChange(e.target.value, 'edit-comment', c.id, e.target.selectionStart, setEditingCommentText, e.target)}
                                  onKeyDown={(e) => handleTextareaKeyDown(e, filteredMentionUsers, 'edit-comment', c.id, mentionState.triggerIdx, editingCommentText, setEditingCommentText)}
                                  rows={3}
                                  className="block w-full rounded-md border border-slate-350 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
                                />
                                <div className="flex gap-2 justify-end">
                                  <Button size="sm" variant="ghost" onClick={() => setEditingCommentId(null)}>Cancel</Button>
                                  <Button size="sm" variant="primary" onClick={() => handleEditComment(c.id, null, editingCommentText)}>Save</Button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-650 mt-1.5 whitespace-pre-wrap leading-relaxed font-medium">{renderTextWithMentions(c.text, assignableUsers)}</p>
                            )}

                            {/* Reactions list */}
                            {(c.reactions ?? []).length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2.5 select-none">
                                {c.reactions!.map((react) => {
                                  const hasReacted = currentUser && react.userIds.includes(currentUser.id);
                                  return (
                                    <button
                                      key={react.emoji}
                                      type="button"
                                      onClick={() => handleToggleReaction(c.id, react.emoji)}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold cursor-pointer transition-all duration-200 ${
                                        hasReacted
                                          ? 'bg-primary/10 border-primary text-primary'
                                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-350'
                                      }`}
                                    >
                                      <span>{react.emoji}</span>
                                      <span>{react.userIds.length}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* Comment Actions (Reply, Like, React, Edit, Delete) */}
                            <div className="flex items-center gap-1 mt-3 text-slate-500 select-none">
                              {/* Reply button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingCommentId(replyingCommentId === c.id ? null : c.id);
                                  setReplyText('');
                                }}
                                title="Reply"
                                className="p-1.5 rounded-full text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                              >
                                <CornerUpLeft className="h-4.5 w-4.5 stroke-[2.3]" />
                              </button>

                              {/* Thumbs up quick reaction */}
                              <button
                                type="button"
                                onClick={() => handleToggleReaction(c.id, '👍')}
                                title="Like"
                                className={`p-1.5 rounded-full transition cursor-pointer ${
                                  currentUser && (c.reactions ?? []).find(r => r.emoji === '👍')?.userIds.includes(currentUser.id)
                                    ? 'text-indigo-650 bg-indigo-50 hover:bg-indigo-100/70'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                <ThumbsUp className="h-4.5 w-4.5 stroke-[2.3]" />
                              </button>

                              {/* React button with popover */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveReactionCommentId(activeReactionCommentId === c.id && activeReactionReplyId === null ? null : c.id);
                                    setActiveReactionReplyId(null);
                                  }}
                                  title="Add Reaction"
                                  className={`p-1.5 rounded-full transition cursor-pointer ${
                                    activeReactionCommentId === c.id && activeReactionReplyId === null
                                      ? 'text-amber-500 bg-amber-50'
                                      : 'text-amber-500 hover:bg-amber-50'
                                  }`}
                                >
                                  <SmilePlus className="h-4.5 w-4.5 stroke-[2.3]" />
                                </button>
                                {activeReactionCommentId === c.id && activeReactionReplyId === null && (
                                  <div className="absolute z-50 flex items-center gap-1 bg-white border border-slate-200 rounded-full p-1 shadow-lg -top-9 select-none -left-2 animate-fade-in">
                                    {['👍', '❤️', '😄', '🎉', '😕', '🚀'].map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => handleToggleReaction(c.id, emoji)}
                                        className="hover:scale-125 transition-transform p-1 text-sm cursor-pointer"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Edit & Delete */}
                              {currentUser && c.userId === currentUser.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(c.id);
                                      setEditingCommentText(c.text);
                                    }}
                                    title="Edit Comment"
                                    className="p-1.5 rounded-full text-purple-650 hover:bg-purple-50 transition cursor-pointer"
                                  >
                                    <Edit2 className="h-4.5 w-4.5 stroke-[2.3]" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm('Are you sure you want to delete this comment?')) {
                                        handleDeleteComment(c.id, null);
                                      }
                                    }}
                                    title="Delete Comment"
                                    className="p-1.5 rounded-full text-red-500 hover:bg-red-50 transition cursor-pointer"
                                  >
                                    <Trash2 className="h-4.5 w-4.5 stroke-[2.3]" />
                                  </button>
                                </>
                              )}
                            </div>

                            {/* Replies List (Threaded) */}
                            {(c.replies ?? []).length > 0 && (
                              <div className="pl-6 mt-3.5 space-y-3.5 border-l-2 border-slate-100">
                                {c.replies!.map((r) => {
                                  const isEditingReply = editingReplyId === r.id;
                                  return (
                                    <div key={r.id} className="flex gap-2.5 items-start">
                                      <Avatar name={r.userName} size="xs" />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[11px] font-bold text-slate-700">{r.userName}</span>
                                          <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-semibold select-none">
                                            {r.editedAt && <span>(edited)</span>}
                                            <span>{formatDate(r.createdAt)}</span>
                                          </div>
                                        </div>

                                        {isEditingReply ? (
                                          <div className="mt-1 flex flex-col gap-2 relative">
                                            <textarea
                                              ref={editReplyTextareaRef}
                                              value={editingReplyText}
                                              onChange={(e) => handleTextareaChange(e.target.value, 'edit-reply', r.id, e.target.selectionStart, setEditingReplyText, e.target)}
                                              onKeyDown={(e) => handleTextareaKeyDown(e, filteredMentionUsers, 'edit-reply', r.id, mentionState.triggerIdx, editingReplyText, setEditingReplyText)}
                                              rows={2}
                                              className="block w-full rounded-md border border-slate-350 bg-white py-1.5 px-3 text-xs placeholder-slate-455 focus:outline-none focus:ring-1 focus:ring-primary/35"
                                            />
                                            <div className="flex gap-2 justify-end">
                                              <Button size="sm" variant="ghost" onClick={() => setEditingReplyId(null)}>Cancel</Button>
                                              <Button size="sm" variant="primary" onClick={() => handleEditComment(c.id, r.id, editingReplyText)}>Save</Button>
                                            </div>
                                          </div>
                                        ) : (
                                          <p className="text-[11px] text-slate-650 mt-1 whitespace-pre-wrap leading-relaxed font-medium">{renderTextWithMentions(r.text, assignableUsers)}</p>
                                        )}

                                        {/* Reply Actions (Edit & Delete if Author) */}
                                        {currentUser && r.userId === currentUser.id && (
                                          <div className="flex items-center gap-1 mt-2 text-slate-500 select-none">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingReplyId(r.id);
                                                setEditingReplyText(r.text);
                                              }}
                                              title="Edit Reply"
                                              className="p-1 rounded-full text-purple-650 hover:bg-purple-50 transition cursor-pointer"
                                            >
                                              <Edit2 className="h-3.5 w-3.5 stroke-[2.3]" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (window.confirm('Are you sure you want to delete this reply?')) {
                                                  handleDeleteComment(c.id, r.id);
                                                }
                                              }}
                                              title="Delete Reply"
                                              className="p-1 rounded-full text-red-500 hover:bg-red-50 transition cursor-pointer"
                                            >
                                              <Trash2 className="h-3.5 w-3.5 stroke-[2.3]" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Reply Input Form */}
                            {replyingCommentId === c.id && (
                              <div className="pl-6 mt-3 flex gap-2.5 items-start animate-fade-in relative">
                                <Avatar name={currentUser?.name ?? ''} size="xs" />
                                <div className="flex-1 min-w-0 bg-white border border-slate-250 rounded-xl p-2 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/35 transition-all">
                                  <textarea
                                    ref={replyTextareaRef}
                                    autoFocus
                                    value={replyText}
                                    onChange={(e) => handleTextareaChange(e.target.value, 'new-reply', c.id, e.target.selectionStart, setReplyText, e.target)}
                                    onKeyDown={(e) => handleTextareaKeyDown(e, filteredMentionUsers, 'new-reply', c.id, mentionState.triggerIdx, replyText, setReplyText)}
                                    placeholder="Write a reply... (use @ to mention)"
                                    rows={2}
                                    className="block w-full resize-none border-0 bg-transparent p-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-0"
                                  />
                                  <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-slate-100/60">
                                    <button
                                      type="button"
                                      onClick={() => setReplyingCommentId(null)}
                                      className="px-2.5 py-1 rounded-md text-[10px] font-bold text-slate-550 hover:bg-slate-100 transition cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAddReply(c.id)}
                                      className="px-3 py-1 rounded-md text-[10px] font-bold bg-primary text-white hover:bg-primary/95 transition shadow-sm cursor-pointer"
                                    >
                                      Reply
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Sub-tab Content: Work Log */}
            {activityTab === 'workLog' && (
              <div className="space-y-4">
                {/* Duration summary */}
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 border border-slate-100 rounded-xl p-3 bg-indigo-50/10 select-none">
                  <span>Logged Duration:</span>
                  <span className="font-extrabold text-indigo-750 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded">
                    {(() => {
                      const totalMin = (activeEditingTask.workLogs ?? []).reduce((acc, wl) => acc + wl.durationMinutes, 0);
                      const hrs = Math.floor(totalMin / 60);
                      const mins = totalMin % 60;
                      return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
                    })()}
                  </span>
                </div>

                {/* Log form */}
                <div className="border border-slate-200/70 rounded-xl p-4 bg-slate-50/40 space-y-4">
                  <Input
                    label="Time Spent (Minutes) *"
                    type="number"
                    min={1}
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(Math.max(1, parseInt(e.target.value) || 0))}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider select-none">
                      Work Description
                    </label>
                    <textarea
                      value={logDesc}
                      onChange={(e) => setLogDesc(e.target.value)}
                      placeholder="Describe the work done..."
                      rows={2}
                      className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={async () => {
                        if (logMinutes <= 0 || !currentUser) return;
                        const newLog = {
                          userId: currentUser.id,
                          userName: currentUser.name,
                          durationMinutes: logMinutes,
                          description: logDesc.trim(),
                          loggedAt: new Date().toISOString(),
                        };
                        const currentLogs = activeEditingTask.workLogs ?? [];
                        const currentHistory = activeEditingTask.history ?? [];
                        const durationStr = logMinutes >= 60 ? `${Math.floor(logMinutes / 60)}h ${logMinutes % 60}m` : `${logMinutes}m`;
                        const historyEntry = {
                          userId: currentUser.id,
                          userName: currentUser.name,
                          action: `logged ${durationStr} of work: "${logDesc.trim().substring(0, 30)}${logDesc.trim().length > 30 ? '...' : ''}"`,
                          createdAt: new Date().toISOString(),
                        };
                        try {
                          await updateTaskMutation.mutateAsync({
                            id: activeEditingTask.id,
                            payload: {
                              workLogs: [...currentLogs, newLog],
                              history: [...currentHistory, historyEntry],
                            },
                            projectId: id!,
                          });
                          setLogDesc('');
                          toast.success('Work log added');
                        } catch (err) {
                          toast.error('Failed to log work');
                        }
                      }}
                      variant="primary"
                      size="sm"
                    >
                      Log Time
                    </Button>
                  </div>
                </div>

                {/* Work logs list */}
                <div className="space-y-3 max-h-[calc(100vh-455px)] overflow-y-auto pr-1">
                  {(activeEditingTask.workLogs ?? []).length === 0 ? (
                    <div className="text-center text-xs text-slate-400 italic py-8">
                      No work logged yet.
                    </div>
                  ) : (
                    (activeEditingTask.workLogs ?? []).slice().reverse().map((l, lIdx) => (
                      <div key={l.id || lIdx} className="flex gap-3 items-start p-3.5 border border-slate-100 rounded-xl bg-slate-50/40 hover:bg-slate-50/70 transition-all">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 select-none">
                            <span className="text-xs font-bold text-slate-800">
                              {l.userName} logged{' '}
                              <span className="font-extrabold text-indigo-750 bg-indigo-50 border border-indigo-150 px-1.5 py-0.5 rounded text-[10px]">
                                {l.durationMinutes >= 60 ? `${Math.floor(l.durationMinutes / 60)}h ${l.durationMinutes % 60}m` : `${l.durationMinutes}m`}
                              </span>
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold">{formatDate(l.loggedAt)}</span>
                          </div>
                          {l.description && (
                            <p className="text-xs text-slate-650 mt-2 leading-relaxed bg-white/80 p-2 rounded border border-slate-100/70 italic font-medium">
                              {l.description}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const updatedLogs = activeEditingTask.workLogs.filter((_, idx) => idx !== (activeEditingTask.workLogs.length - 1 - lIdx));
                            const currentHistory = activeEditingTask.history ?? [];
                            const durationStr = l.durationMinutes >= 60 ? `${Math.floor(l.durationMinutes / 60)}h ${l.durationMinutes % 60}m` : `${l.durationMinutes}m`;
                            const historyEntry = {
                              userId: currentUser!.id,
                              userName: currentUser!.name,
                              action: `deleted work log of ${durationStr}`,
                              createdAt: new Date().toISOString(),
                            };
                            try {
                              await updateTaskMutation.mutateAsync({
                                id: activeEditingTask.id,
                                payload: {
                                  workLogs: updatedLogs,
                                  history: [...currentHistory, historyEntry],
                                },
                                projectId: id!,
                              });
                              toast.success('Work log deleted');
                            } catch (err) {
                              toast.error('Failed to delete work log');
                            }
                          }}
                          className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-550 transition cursor-pointer shrink-0 ml-1"
                          title="Delete work log"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Sub-tab Content: History */}
            {activityTab === 'history' && (
              <div className="space-y-4 max-h-[calc(100vh-230px)] overflow-y-auto pr-1 select-none">
                {(activeEditingTask.history ?? []).length === 0 ? (
                  <div className="text-center text-xs text-slate-400 italic py-8">
                    No history logged yet.
                  </div>
                ) : (
                  <div className="relative ml-4 border-l-2 border-slate-100 pl-6 space-y-4 py-2">
                    {(activeEditingTask.history ?? []).slice().reverse().map((h, hIdx) => {
                      const action = h.action.toLowerCase();
                      let markerBg = 'bg-blue-500';
                      let markerRing = 'ring-blue-100';
                      let cardBg = 'bg-slate-50/30';
                      let borderCol = 'border-slate-100';

                      if (action.includes('create') || action.includes('added')) {
                        markerBg = 'bg-emerald-500';
                        markerRing = 'ring-emerald-100';
                        cardBg = 'bg-emerald-50/10';
                        borderCol = 'border-emerald-100/50';
                      } else if (action.includes('delete') || action.includes('removed')) {
                        markerBg = 'bg-rose-500';
                        markerRing = 'ring-rose-100';
                        cardBg = 'bg-rose-50/10';
                        borderCol = 'border-rose-100/50';
                      } else if (action.includes('comment')) {
                        markerBg = 'bg-amber-500';
                        markerRing = 'ring-amber-100';
                        cardBg = 'bg-amber-50/10';
                        borderCol = 'border-amber-100/50';
                      } else if (action.includes('status') || action.includes('resolved') || action.includes('completed') || action.includes('priority')) {
                        markerBg = 'bg-indigo-500';
                        markerRing = 'ring-indigo-100';
                        cardBg = 'bg-indigo-50/10';
                        borderCol = 'border-indigo-100/50';
                      }

                      return (
                        <div key={h.id || hIdx} className="relative group transition-all duration-200">
                          {/* Marker dot with highlight effect */}
                          <span className={`absolute -left-[31px] top-2.5 h-2.5 w-2.5 rounded-full ${markerBg} border-2 border-white ring-4 ${markerRing} group-hover:scale-125 transition-transform duration-200`} />

                          {/* Log Card */}
                          <div className={`p-3 border ${borderCol} rounded-xl ${cardBg} transition hover:bg-white hover:shadow-sm flex gap-3 items-start`}>
                            <Avatar name={h.userName} size="xs" />
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start gap-2">
                                <p className="text-xs text-slate-705 font-medium leading-relaxed">
                                  <span className="font-extrabold text-slate-900">{h.userName}</span>{' '}
                                  {h.action}
                                </p>
                              </div>
                              <span className="inline-block text-[9px] text-slate-400 font-bold mt-1.5 bg-white border border-slate-100 px-1.5 py-0.5 rounded">
                                {formatDate(h.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* ---------------------------------------------------- */}
      {/* BUG DRAWER (CREATE / EDIT) */}
      {/* ---------------------------------------------------- */}
      <Drawer
        isOpen={isBugDrawerOpen}
        onClose={() => setIsBugDrawerOpen(false)}
        title={editingBug ? 'Edit Bug Log' : 'Log a New Bug'}
      >
        <form onSubmit={handleSaveBug} className="space-y-4">
          <Input
            label="Bug Summary *"
            value={bugFormTitle}
            onChange={(e) => {
              setBugFormTitle(e.target.value);
              setBugErrors({});
            }}
            error={bugErrors.title}
            placeholder="e.g. Session cookies expire prematurely on checkout"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
              Description / Steps to Reproduce
            </label>
            <textarea
              value={bugFormDescription}
              onChange={(e) => setBugFormDescription(e.target.value)}
              rows={4}
              placeholder="Include browser environment, logs, or error codes..."
              className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Status"
              options={[
                { value: 'OPEN', label: 'Open' },
                { value: 'IN_PROGRESS', label: 'In Progress' },
                { value: 'RESOLVED', label: 'Resolved' },
                { value: 'CLOSED', label: 'Closed' },
              ]}
              value={bugFormStatus}
              onChange={(val) => setBugFormStatus(val as BugStatus)}
            />

            <Select
              label="Severity"
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'CRITICAL', label: 'Critical' },
              ]}
              value={bugFormSeverity}
              onChange={(val) => setBugFormSeverity(val as BugSeverity)}
            />
          </div>

          <Select
            label="Assignee"
            options={userSelectOptions}
            value={bugFormAssignee}
            onChange={(val) => setBugFormAssignee(val)}
            placeholder="Select assignee"
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsBugDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={createBugMutation.isPending || updateBugMutation.isPending}
            >
              {editingBug ? 'Save Changes' : 'Log Bug'}
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Project detail drawer for settings */}
      <ProjectDetailDrawer
        project={project}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onUpdate={handleUpdateProject}
        onDelete={handleDeleteProject}
        users={assignableUsers}
        teams={teams}
        canEdit={canUpdate}
        canDelete={canDelete}
      />

      {/* Archived tasks */}
      <Modal isOpen={isArchiveOpen} onClose={() => setIsArchiveOpen(false)} title={`Archived Tasks (${archivedTasks.length})`} size="md">
        {archivedTasks.length === 0 ? (
          <p className="text-sm text-slate-400 italic py-6 text-center">No archived tasks.</p>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {archivedTasks.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-3 py-2.5 border border-slate-200 rounded-md bg-slate-50/50">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">{t.title}</p>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.status.replace('_', ' ')}</span>
                </div>
                {canUpdate && (
                  <button
                    onClick={() => { patchTask(t, { archived: false }); toast.success('Task restored'); }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-dark px-2 py-1 rounded-md hover:bg-primary-glow/10 cursor-pointer"
                    title="Restore to board"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                  </button>
                )}
                {canDelete && (
                  <button
                    onClick={() => { deleteTaskMutation.mutate({ id: t.id, projectId: id! }); toast.success('Task deleted'); }}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete permanently"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete confirmations */}
      <ConfirmDialog
        isOpen={taskToDeleteId !== null}
        onCancel={() => setTaskToDeleteId(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message="Are you sure you want to permanently delete this task? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteTaskMutation.isPending}
      />

      <ConfirmDialog
        isOpen={bugToDeleteId !== null}
        onCancel={() => setBugToDeleteId(null)}
        onConfirm={handleDeleteBug}
        title="Delete Bug"
        message="Are you sure you want to permanently delete this bug log? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteBugMutation.isPending}
      />

      {mentionState.target && filteredMentionUsers.length > 0 && createPortal(
        <div
          ref={portalRef}
          style={{
            position: 'absolute',
            top: `${mentionPortalCoords.top}px`,
            left: `${mentionPortalCoords.left}px`,
            width: `${mentionPortalCoords.width}px`,
            maxWidth: '280px',
            transform: mentionPortalCoords.direction === 'up' ? 'translateY(-100%)' : 'none'
          }}
          className="z-[9999] bg-white border border-slate-350 rounded-md overflow-y-auto max-h-48 animate-fade-in divide-y divide-slate-100"
        >
          {filteredMentionUsers.map((user, idx) => (
            <button
              key={user.id}
              type="button"
              onClick={() => {
                let text = '';
                let setText: (s: string) => void = () => {};
                let ref: HTMLTextAreaElement | null = null;

                if (mentionState.target === 'new-comment') {
                  text = commentText;
                  setText = setCommentText;
                  ref = commentTextareaRef.current;
                } else if (mentionState.target === 'edit-comment') {
                  text = editingCommentText;
                  setText = setEditingCommentText;
                  ref = editCommentTextareaRef.current;
                } else if (mentionState.target === 'edit-reply') {
                  text = editingReplyText;
                  setText = setEditingReplyText;
                  ref = editReplyTextareaRef.current;
                } else if (mentionState.target === 'new-reply') {
                  text = replyText;
                  setText = setReplyText;
                  ref = replyTextareaRef.current;
                }

                selectMentionUser(user, mentionState.target!, mentionState.targetId, mentionState.triggerIdx, text, setText, ref);
              }}
              className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 cursor-pointer transition ${
                idx === selectedMentionUserIndex ? 'bg-primary/10 text-primary font-bold' : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Avatar name={user.name} size="xs" />
              <div className="flex-1 min-w-0">
                <p className="truncate font-semibold">{user.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
              </div>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
};
