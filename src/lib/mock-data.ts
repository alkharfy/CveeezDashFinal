import type { User, Task, Notification, UserRole, TaskPriority, TaskStatus } from './types';

const now = new Date();

export const mockUsers: User[] = [
  {
    uid: 'admin-01',
    displayName: 'Adham El-Sayed',
    email: 'adham.elsayed@example.com',
    role: 'admin',
    photoURL: 'https://picsum.photos/seed/101/100/100',
    createdAt: new Date(now.setDate(now.getDate() - 30)),
    updatedAt: new Date(),
    status: 'active',
  },
  {
    uid: 'mod-01',
    displayName: 'Mariam Adel',
    email: 'mariam.adel@example.com',
    role: 'moderator',
    photoURL: 'https://picsum.photos/seed/102/100/100',
    createdAt: new Date(now.setDate(now.getDate() - 20)),
    updatedAt: new Date(),
    status: 'active',
  },
  {
    uid: 'design-01',
    displayName: 'Khaled Hassan',
    email: 'khaled.hassan@example.com',
    role: 'designer',
    photoURL: 'https://picsum.photos/seed/103/100/100',
    createdAt: new Date(now.setDate(now.getDate() - 10)),
    updatedAt: new Date(),
    status: 'active',
  },
];

const taskStatuses: TaskStatus[] = ['new', 'in_progress', 'waiting', 'done', 'cancelled'];
const taskPriorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const taskTitles = [
  "Design a new logo for 'Future Foods'",
  "Develop the homepage UI for 'TechCorp'",
  "Fix login bug on the mobile app",
  "Prepare presentation for Q3 review",
  "Wireframe the user profile page",
  "Create social media assets for launch campaign",
  "Update the database schema for new feature",
  "Client follow-up call with 'Global Exports'",
  "Onboard new designer to the project",
  "Plan the sprint for the next two weeks",
  "Review and approve moderator's changes",
  "Finalize the design for the checkout flow",
  "Implement two-factor authentication",
  "Debug performance issues on the dashboard",
  "Write documentation for the new API",
];

export const mockTasks: Task[] = taskTitles.map((title, index) => {
  const creator = mockUsers[index % 2]; // Admin or Moderator
  const status = taskStatuses[index % taskStatuses.length];
  const priority = taskPriorities[index % taskPriorities.length];
  const createdAt = new Date(now.getTime() - (15 - index) * 24 * 60 * 60 * 1000);
  const updatedAt = new Date(createdAt.getTime() + index * 12 * 60 * 60 * 1000);
  const dueDate = status === 'done' || status === 'cancelled' ? undefined : new Date(now.getTime() + (index % 5 + 1) * 24 * 60 * 60 * 1000);

  return {
    taskId: `task-${1000 + index}`,
    title,
    description: `A detailed description for the task: "${title}". This may include links or markdown.`,
    priority,
    status,
    createdAt,
    updatedAt,
    dueDate,
    creator: {
      uid: creator.uid,
      role: creator.role,
      name: creator.displayName,
    },
    assignees: {
      moderatorId: index % 3 === 0 ? mockUsers[1].uid : (index % 3 === 1 ? null : mockUsers[1].uid),
      designerId: index % 2 === 0 ? mockUsers[2].uid : null,
    },
    watchers: [mockUsers[0].uid],
    client: {
      id: `client-${200 + index}`,
      name: `Client Name ${index}`,
      phone: `+2010012345${index.toString().padStart(2, '0')}`,
    },
    attachments: index % 4 === 0 ? [
        {
          name: 'design_brief.pdf',
          path: `tasks/task-${1000 + index}/design_brief.pdf`,
          size: 1024 * 128,
          contentType: 'application/pdf',
          uploadedBy: creator.uid,
          uploadedAt: createdAt,
        },
      ]
    : [],
    audit: {
      lastUpdatedBy: creator.uid,
      lastAction: 'create',
    },
  };
});

export const mockNotifications: Notification[] = [
  {
    id: 'notif-01',
    to: 'mod-01',
    type: 'task_created',
    taskId: 'task-1000',
    title: 'New Task Assigned',
    body: "You have been assigned a new task: 'Design a new logo for 'Future Foods''",
    isRead: false,
    createdAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
  },
  {
    id: 'notif-02',
    to: 'design-01',
    type: 'status_changed',
    taskId: 'task-1002',
    title: 'Task Status Updated',
    body: "The status of 'Fix login bug on the mobile app' was changed to 'in_progress'.",
    isRead: false,
    createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
    meta: {
      statusFrom: 'new',
      statusTo: 'in_progress',
    },
  },
  {
    id: 'notif-03',
    to: 'admin-01',
    type: 'mention',
    taskId: 'task-1004',
    title: 'You were mentioned',
    body: "Mariam Adel mentioned you in a comment on 'Wireframe the user profile page'.",
    isRead: true,
    createdAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
  },
  {
    id: 'notif-04',
    to: 'mod-01',
    type: 'task_updated',
    taskId: 'task-1001',
    title: 'Task Details Updated',
    body: "The due date for 'Develop the homepage UI for 'TechCorp'' has been updated.",
    isRead: true,
    createdAt: new Date(now.getTime() - 10 * 60 * 60 * 1000),
  },
];
