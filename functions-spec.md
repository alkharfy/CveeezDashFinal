# Cloud Functions Behavior Specification for CVEEEZ Dash

## 1. Task Triggers

### `onTaskCreate`

*   **Trigger:** `functions.firestore.document('tasks/{taskId}').onCreate`
*   **Logic:**
    1.  When a new task is created, a Cloud Function is triggered.
    2.  The function identifies all relevant users to notify:
        *   `assignees.moderatorId` (if not null)
        *   `assignees.designerId` (if not null)
        *   Users listed in the `watchers` array.
    3.  For each unique recipient, a new document is created in the `notifications` collection.
    4.  A push notification is sent to each recipient using the FCM tokens stored in their respective `users` document.

### `onTaskUpdate`

*   **Trigger:** `functions.firestore.document('tasks/{taskId}').onUpdate`
*   **Logic:**
    1.  The function compares the `before` and `after` snapshots of the task document.
    2.  **Status Change:** If `status` has changed, a notification is sent to all assignees and watchers, detailing the status change (e.g., "Task moved from In Progress to Done").
    3.  **Assignee Change:** If `assignees.moderatorId` or `assignees.designerId` has changed, a notification is sent to the *new* assignee.
    4.  Notifications and push messages are generated and sent similarly to `onTaskCreate`.

## 2. Token Hygiene

*   **Mechanism:** Integrated into FCM send logic.
*   **Logic:**
    1.  When sending a push notification, the function captures the response from the FCM service.
    2.  If the response indicates an invalid or expired token (e.g., `messaging/registration-token-not-registered`), the function will remove that token from the `fcmTokens` array in the corresponding user's document.

## 3. Admin Callable Operations

### `setRole`

*   **Type:** HTTPS Callable Function
*   **Authentication:** The function first verifies that the calling user has an 'admin' role by checking their Auth custom claims.
*   **Parameters:**
    *   `uid` (string): The UID of the user to modify.
    *   `role` (string): The new role to assign (e.g., 'admin', 'moderator', 'designer').
*   **Logic:**
    1.  The function sets a custom claim named `role` on the target user's Authentication record.
    2.  It then updates the `role` field in the corresponding `users/{uid}` document to the same value.

### `seedData` (Development Only)

*   **Type:** HTTPS Callable Function
*   **Authentication:** Admin-only, as with `setRole`.
*   **Environment:** This function should be deployed only to the development environment.
*   **Logic:** Creates a predefined set of sample users (admin, moderator, designer) and tasks to facilitate testing.

## 4. Environment Segregation

*   **Practice:** Use of Firebase project aliases (`dev`, `prod`).
*   **Deployment:** Functions are deployed to the appropriate project using commands like `firebase use prod && firebase deploy --only functions`.
*   **Configuration:** Environment-specific configuration (e.g., API keys) can be managed using environment variables in Cloud Functions.