# Storage Rules Behavior Specification for CVEEEZ Dash

## 1. File Path Structure

*   All files are stored under the path `tasks/{taskId}/{fileName}`.

## 2. Access Control

*   **Read:** A user can read a file in Storage if they have read access to the corresponding task document in Firestore. This is checked by calling `exists(/databases/$(database)/documents/tasks/$(taskId))` and then verifying the user's role and relationship to the task (creator, assignee, watcher, or admin).
*   **Write (Upload):** A user can upload a file if they have write access to the task, as defined in the Firestore rules.
*   **Delete:** Deleting files is restricted to admins.

## 3. Data Validation

*   **Content-Type:** The rules enforce that only files with `image/*` or `application/pdf` content types can be uploaded.
*   **File Size:** The maximum file size is limited to 10 MB (`request.resource.size < 10 * 1024 * 1024`).

## 4. Implementation

The following `storage.rules` file implements this behavior:

```
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    match /tasks/{taskId}/{allPaths=**} {
      // Helper function to check for Firestore read access to the task
      function canReadTask() {
        let uid = request.auth.uid;
        let task = firestore.get(/databases/(default)/documents/tasks/$(taskId)).data;
        return request.auth != null && (
          task.creator.uid == uid ||
          task.assignees.moderatorId == uid ||
          task.assignees.designerId == uid ||
          (uid in task.watchers) ||
          firestore.get(/databases/(default)/documents/users/$(uid)).data.role == 'admin'
        );
      }

      allow read: if canReadTask();
      allow write: if request.auth != null && (
        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
        firestore.get(/databases/(default)/documents/tasks/$(taskId)).data.assignees.moderatorId == request.auth.uid ||
        firestore.get(/databases/(default)/documents/tasks/$(taskId)).data.assignees.designerId == request.auth.uid
      ) && request.resource.size < 10 * 1024 * 1024
        && (request.resource.contentType.matches('image/.*') || request.resource.contentType == 'application/pdf');
    }
  }
}
```
