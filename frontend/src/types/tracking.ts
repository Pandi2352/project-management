export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
}

export interface Task {
  id: string;
  key?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string;
  assigneeId: TaskAssignee | null;
  storyId: string | null;
  sprintId: string | null;
  flagged: boolean;
  labels: string[];
  cover: string;
  archived: boolean;
  dueDate: string | null;
  customFields?: Record<string, string>;
  dependencies?: { id: string; key?: string; title: string; status: TaskStatus; priority: TaskPriority; dueDate: string | null }[];
  releaseId?: any;
  createdAt: string;
  updatedAt: string;
  subtasks: {
    id: string;
    title: string;
    completed: boolean;
    priority: TaskPriority;
    assigneeId: TaskAssignee | null;
    status: TaskStatus;
  }[];
  comments: {
    id: string;
    userId: string;
    userName: string;
    text: string;
    createdAt: string;
    editedAt?: string | null;
    replies?: {
      id: string;
      userId: string;
      userName: string;
      text: string;
      createdAt: string;
      editedAt?: string | null;
    }[];
    reactions?: {
      emoji: string;
      userIds: string[];
    }[];
  }[];
  workLogs: { id: string; userId: string; userName: string; durationMinutes: number; description: string; loggedAt: string }[];
  history: { id: string; userId: string; userName: string; action: string; createdAt: string }[];
}

export interface TaskPayload {
  title: string;
  key?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  projectId: string;
  assigneeId?: string | null;
  storyId?: string | null;
  sprintId?: string | null;
  flagged?: boolean;
  labels?: string[];
  cover?: string;
  archived?: boolean;
  dueDate?: string | null;
  customFields?: Record<string, string>;
  dependencies?: string[];
  releaseId?: string | null;
  subtasks?: {
    id?: string;
    title: string;
    completed: boolean;
    priority?: TaskPriority;
    assigneeId?: string | null;
    status?: TaskStatus;
  }[];
  comments?: {
    id?: string;
    userId: string;
    userName: string;
    text: string;
    createdAt?: string;
    editedAt?: string | null;
    replies?: {
      id?: string;
      userId: string;
      userName: string;
      text: string;
      createdAt?: string;
      editedAt?: string | null;
    }[];
    reactions?: {
      emoji: string;
      userIds: string[];
    }[];
  }[];
  workLogs?: { id?: string; userId: string; userName: string; durationMinutes: number; description: string; loggedAt?: string }[];
  history?: { id?: string; userId: string; userName: string; action: string; createdAt?: string }[];
}

export type BugStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type BugSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Bug {
  id: string;
  title: string;
  description: string;
  status: BugStatus;
  severity: BugSeverity;
  projectId: string;
  assigneeId: TaskAssignee | null;
  createdAt: string;
  updatedAt: string;
}

export interface BugPayload {
  title: string;
  description?: string;
  status?: BugStatus;
  severity?: BugSeverity;
  projectId: string;
  assigneeId?: string | null;
}
