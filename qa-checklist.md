
# QA Checklist for CVEEEZ Dash Acceptance Criteria

This checklist is used to verify that the application meets all specified acceptance criteria before a production release.

### Roles and Access
- [ ] **Moderator**: Log in as a moderator. Verify that the "My tasks" screen only shows tasks where the user is the creator, the assignee, or a watcher.
- [ ] **Designer**: Log in as a designer. Verify that the "My tasks" screen only shows tasks where the user is the assignee or a watcher. Attempt to update a field they are not allowed to change (e.g., `priority`); verify the operation fails with a "permission-denied" error.
- [ ] **Admin**: Log in as an admin. Verify that the "All tasks" screen is visible and shows all tasks. Verify the ability to open and modify any task. Verify the ability to modify a user's role in their profile.

### Task Lifecycle
- [ ] **Task Creation**: Create a new task as a moderator. Verify that a notification document is created in Firestore for the assigned designer. Verify the designer receives an FCM push notification.
- [ ] **Status Change**: Change a task's status from "new" to "in_progress". Verify that a notification document is created for all assignees and watchers with the correct `meta.statusFrom` and `meta.statusTo` fields.

### Storage Security
- [ ] **Unauthorized Access**: Using an authenticated user, attempt to construct and use a download URL for a file in a task they are not assigned to. Verify the download fails with a permission error.
- [ ] **Public Access**: Attempt to access a storage object's URL directly in a browser without authentication. Verify access is denied.
- [ ] **File Constraints**: Attempt to upload a file larger than 10MB. Verify the upload fails. Attempt to upload a `.txt` file. Verify the upload fails.

### Indexes and Performance
- [ ] **Index Verification**: Confirm in the production Firebase Console that all composite indexes listed in `indexes.md` exist and are enabled.
- [ ] **Paginated Loading**: Navigate to a list with more than 20 tasks. Verify that only the first 20 tasks are loaded initially and that more are loaded upon scrolling.

### App Check
- [ ] **Enforcement Check**: In the production Firebase project, verify that App Check is set to "Enforced" for Firestore, Cloud Functions, and Storage.

### Token Hygiene
- [ ] **Invalid Token Removal**: Manually add an invalid FCM token to a user document. Trigger a notification to that user. Verify the invalid token is automatically removed from the `fcmTokens` array.

    