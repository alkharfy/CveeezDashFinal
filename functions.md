
# Cloud Functions Behavior Specification for CVEEEZ Dash

This document outlines the behavior of all Cloud Functions required for the CVEEEZ Dash application.

## 1. Task Triggers

### 1.1 `onTaskCreate`
- **Trigger Type**: Firestore `onCreate`
- **Collection**: `tasks`
- **Description**: Triggered when a new task document is created.
- **Actions**:
    1.  **Identify Recipients**: Collect a deduplicated list of user UIDs from `task.assignees.moderatorId`, `task.assignees.designerId`, and `task.watchers`. Exclude the `task.creator.uid`.
    2.  **Create Notifications**: For each recipient UID, create a new document in the `notifications` collection with the following fields:
        -   `to`: The recipient's UID.
        -   `type`: 'task_created'.
        -   `taskId`: The ID of the newly created task.
        -   `title`: "New Task Assigned: {task.title}".
        -   `body`: "A new task has been created and assigned to you or you are watching it."
        -   `isRead`: `false`.
        -   `createdAt`: Server timestamp.
    3.  **Send Push Notifications**: For each recipient, fetch their device tokens from `users/{uid}.fcmTokens`. Send a targeted push notification (unicast) via FCM with a payload containing the notification title, body, and `taskId` for deep-linking.

### 1.2 `onTaskUpdate`
- **Trigger Type**: Firestore `onUpdate`
- **Collection**: `tasks`
- **Description**: Triggered when a task document is updated.
- **Actions**:
    1.  **Detect Relevant Changes**: Compare `change.before.data()` and `change.after.data()` to detect changes in `status`, `assignees.moderatorId`, or `assignees.designerId`.
    2.  **Handle Status Change**:
        -   If `status` changes, identify all assignees and watchers as recipients.
        -   Create a `notifications` document for each recipient with:
            -   `type`: 'status_changed'.
            -   `title`: "Task Status Updated: {task.title}".
            -   `body`: "The status of a task you are assigned to or watching has changed from '{before.status}' to '{after.status}'."
            -   `meta`: `{ "statusFrom": "{before.status}", "statusTo": "{after.status}" }`.
        -   Send FCM push notifications to all recipients.
    3.  **Handle Assignee Change**:
        -   If `assignees` change, identify any *newly added* assignees.
        -   Create a `notifications` document for each new assignee with `type: 'task_created'`.
        -   Send FCM push notifications to new assignees only to avoid spam.

## 2. Admin Callable Operations

### 2.1 `setUserRole`
- **Type**: Callable Function
- **Authentication**: Must be invoked by an authenticated user.
- **Authorization**: The function must verify the caller has an `admin` custom claim.
- **Input**: `{ "uid": string, "role": string }` where `role` is one of `admin`, `moderator`, `designer`, `client`.
- **Actions**:
    1.  Perform input validation on `uid` and `role`.
    2.  Use the Firebase Admin SDK to set the custom claim for the target user: `admin.auth().setCustomUserClaims(uid, { role: role })`.
    3.  Update the user's document in Firestore: `db.collection('users').doc(uid).update({ role: role })`.
    4.  Return a success or error message.

### 2.2 `seedDevelopmentData` (Development Only)
- **Type**: Callable Function
- **Authentication**: Must be invoked by an authenticated user.
- **Authorization**: The function must verify the caller has an `admin` custom claim.
- **Environment**: This function should be deployed *only* to the development Firebase project.
- **Actions**:
    1.  Creates a predefined set of sample users with different roles (`admin`, `moderator`, `designer`).
    2.  Sets custom claims for each sample user.
    3.  Creates a small number of sample tasks assigned to the created users.
    4.  Returns a summary of the created data.

## 3. Token Hygiene

- **Mechanism**: Integrated into FCM send logic.
- **Description**: When sending an FCM message, the `sendToDevice` method in the Admin SDK returns a response indicating the status of each token.
- **Actions**:
    1.  Iterate through the results of the send operation.
    2.  If a result indicates an error code of `messaging/invalid-registration-token` or `messaging/registration-token-not-registered`, the token is invalid.
    3.  Trigger a Firestore update to remove the invalid token from the corresponding `users/{uid}.fcmTokens` array. This is a "lazy cleanup" approach.

    