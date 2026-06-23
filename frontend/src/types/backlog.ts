export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED';

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  projectId: string;
  status: SprintStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
}

export type EpicStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE';

export interface Epic {
  id: string;
  title: string;
  description: string;
  status: EpicStatus;
  projectId: string;
  color: string;
}

export type StoryStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type StoryPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Story {
  id: string;
  title: string;
  description: string;
  status: StoryStatus;
  priority: StoryPriority;
  storyPoints: number;
  projectId: string;
  epicId: string | null;
  sprintId: string | null;
  assigneeId: string | null;
  createdAt: string;
}
