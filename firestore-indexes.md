# Firestore Index Creation Checklist for CVEEEZ Dash

This document lists the composite indexes required for the app's filtering and sorting queries. These should be created in the Firebase console before deploying the app to production.

## Required Composite Indexes:

1.  **Collection:** `tasks`
    *   **Fields:**
        1.  `assignees.moderatorId` (Ascending)
        2.  `createdAt` (Descending)

2.  **Collection:** `tasks`
    *   **Fields:**
        1.  `assignees.designerId` (Ascending)
        2.  `createdAt` (Descending)

3.  **Collection:** `tasks`
    *   **Fields:**
        1.  `status` (Ascending)
        2.  `updatedAt` (Descending)
