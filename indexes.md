
# Firestore Composite Index Creation Checklist

This document lists all composite indexes required for CVEEEZ Dash to function correctly. These must be created in the Firebase Console for both the development and production projects.

### Index 1: Moderator's Tasks
- **Collection**: `tasks`
- **Fields**:
    1. `assignees.moderatorId` (Ascending)
    2. `createdAt` (Descending)
- **Purpose**: Efficiently fetches tasks assigned to a specific moderator, sorted by creation date.

### Index 2: Designer's Tasks
- **Collection**: `tasks`
- **Fields**:
    1. `assignees.designerId` (Ascending)
    2. `createdAt` (Descending)
- **Purpose**: Efficiently fetches tasks assigned to a specific designer, sorted by creation date.

### Index 3: Filter by Status
- **Collection**: `tasks`
- **Fields**:
    1. `status` (Ascending)
    2. `updatedAt` (Descending)
- **Purpose**: Allows admins to filter all tasks by status, sorted by the most recently updated.

### Index 4: Phone Number Lookup
- **Collection**: `tasks`
- **Fields**:
    1. `search.phone` (Ascending)
    2. `createdAt` (Descending)
- **Purpose**: Enables fast lookups of tasks based on a normalized client phone number.

### Index 5: Combined Sorting
- **Collection**: `tasks`
- **Fields**:
    1. `priority` (Ascending)
    2. `status` (Ascending)
    3. `updatedAt` (Descending)
- **Purpose**: Supports complex sorting of tasks first by priority, then by status, and finally by update time.

### Index 6: Moderator Tasks by Status and Due Date
- **Collection**: `tasks`
- **Fields**:
    1. `assignees.moderatorId` (Ascending)
    2. `status` (Ascending)
    3. `dueDate` (Ascending)
- **Purpose**: Supports a query for a moderator's tasks, filtered by status and sorted by due date.

