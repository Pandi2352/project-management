export type ProjectStatus =
  | 'BACKLOG'
  | 'TODO'
  | 'IN_PROGRESS'
  | 'IN_REVIEW'
  | 'DONE'
  | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  avatarUrl?: string;
  email: string;
}

export interface ProjectLabel {
  name: string;
  color: string; // palette key, see LABEL_PALETTE
}

export type CustomFieldType = 'text' | 'number' | 'date' | 'select' | 'checkbox';

export interface CustomFieldDef {
  key: string;
  label: string;
  type: CustomFieldType;
  options?: string[]; // for 'select'
}

export interface Project {
  id: string;
  key: string; // e.g., PRJ-1
  name: string;
  client: string;
  email: string;
  phone: string;
  status: ProjectStatus;
  assignee: User | null; // Project Manager / PM
  teamLead: User | null;
  developers: User[];
  wallpaper: string;
  createdAt: string; // ISO date string
  budget: number; // Budget in USD
  notes?: string;
  labels?: ProjectLabel[];
  customFields?: CustomFieldDef[];
}
