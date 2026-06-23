export type UserStatus = 'ACTIVE' | 'INVITED' | 'DISABLED';

export interface NotificationChannel {
  email: boolean;
  push: boolean;
  inApp: boolean;
}

export type NotificationPreferences = Record<string, NotificationChannel>;

export interface UserPreferences {
  theme: string;
  font: string;
}

/** The authenticated user (from /auth/login and /auth/me). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status?: UserStatus;
  avatarUrl?: string;
  permissions: string[];
  preferences?: UserPreferences;
  notificationPreferences?: NotificationPreferences;
  lastLoginAt?: string | null;
  createdAt?: string;
}

/** A user row in the management table. */
export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: UserStatus;
  avatarUrl?: string;
  lastLoginAt?: string | null;
  createdAt: string;
  preferences?: UserPreferences;
  notificationPreferences?: NotificationPreferences;
}

export interface Role {
  id: string;
  key: string;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface Invitation {
  id: string;
  email: string;
  role: string;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  logoUrl: string;
  timezone: string;
  language: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  userId: string;
  name: string;
  email: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  members: TeamMember[];
  leadUserId: string | null;
  memberCount: number;
  notes?: string;
  notesColor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionGroup {
  group: string;
  permissions: { key: string; description: string }[];
}

export interface TechTalkAuthor {
  userId: string;
  name: string;
  email: string;
}

export interface TechTalkPost {
  id: string;
  title: string;
  content: string;
  author: TechTalkAuthor;
  tags: string[];
  likes: string[];
  likeCount: number;
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
}
