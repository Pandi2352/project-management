export type NotificationType = 'MENTION' | 'ASSIGNMENT' | 'DUE_DATE' | 'SYSTEM';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  link?: string;
  createdAt: string;
  updatedAt: string;
}
