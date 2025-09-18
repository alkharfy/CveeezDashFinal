# Operational Runbook for CVEEEZ Dash

## 1. Role Assignment

*   **Procedure:**
    1.  An admin user navigates to the user management section of the app (or uses a dedicated admin tool).
    2.  The admin selects a user and a new role.
    3.  The app calls the `setRole` callable function with the user's `uid` and the new `role`.
*   **Permissions:** Only admins can perform this action.

## 2. Token Maintenance

*   **Process:** Token hygiene is handled automatically by the `onTaskCreate` and `onTaskUpdate` Cloud Functions. No manual intervention is required.

## 3. Incident Response

### Permission Errors

*   **Symptom:** A user sees a "permission denied" error.
*   **Response:**
    1.  Instruct the user to contact an administrator.
    2.  The administrator should verify the user's assigned role in both Auth custom claims and the `users` collection.
    3.  If there is a mismatch, the admin should use the `setRole` function to correct it.

### Missing Indexes

*   **Symptom:** A query fails with an error indicating a missing index.
*   **Response:**
    1.  Identify the missing index from the error message.
    2.  Create the required composite index in the Firebase console.
    3.  This should be a rare occurrence if the `firestore-indexes.md` checklist is followed before release.
