export type UserRole = 'admin' | 'moderator' | 'designer' | 'client';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'new' | 'in_progress' | 'waiting' | 'done' | 'cancelled';

export interface User {
  uid: string;
  displayName?: string;
  email?: string;
  phone?: string;
  photoURL?: string;
  role: UserRole;
  fcmTokens?: string[];
  status?: 'active' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface Attachment {
  name: string;
  path: string;
  size: number;
  contentType: string;
  uploadedBy: string;
  uploadedAt: Date;
}

export interface Task {
  taskId: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  creator: {
    uid: string;
    role: UserRole;
    name?: string;
  };
  assignees: {
    moderatorId?: string | null;
    designerId?: string | null;
  };
  watchers?: string[];
  client?: {
    id?: string;
    name?: string;
    phone?: string;
    notes?: string;
  };
  attachments?: Attachment[];
  search?: {
    keywords?: string[];
    phone?: string;
  };
  audit?: {
    lastUpdatedBy: string;
    lastAction: 'create' | 'update' | 'status_change' | 'attach' | 'comment';
  };
}

export interface Notification {
  id: string;
  to: string;
  type: 'task_created' | 'task_updated' | 'status_changed' | 'mention';
  taskId?: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: Date;
  meta?: {
    statusFrom?: TaskStatus;
    statusTo?: TaskStatus;
  };
}
