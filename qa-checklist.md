# QA Checklist for CVEEEZ Dash

## 1. Roles and Access

*   [ ] A user with the `moderator` role can open "My tasks" and see only tasks assigned to them, watched by them, or created by them.
*   [ ] A user with the `designer` role can see tasks assigned to them or watched by them and can only update allowed fields.
*   [ ] An admin can see and modify any task and any user document.

## 2. Task Lifecycle

*   [ ] Creating a task triggers the creation of the correct notification documents.
*   [ ] Creating a task sends FCM notifications to the correct recipients.
*   [ ] Changing a task's status or assignees generates the correct notifications and FCM messages.

## 3. Storage Security

*   [ ] Users cannot read or write attachments for tasks they are not authorized to access.
*   [ ] Public reads of Storage files are blocked.

## 4. Indexes

*   [ ] All composite indexes from the `firestore-indexes.md` document exist in the production project.
*   [ ] The app performs all list filtering and sorting queries without index-related errors.

## 5. App Check

*   [ ] App Check is enforced on all relevant services in the production environment.

## 6. Token Hygiene

*   [ ] Invalid FCM tokens are removed from user documents automatically upon a failed send.

## 7. Performance

*   [ ] All list screens load using paginated queries.
*   [ ] There are no unbounded reads in the app.

## 8. Data Integrity

*   [ ] All field names and enumerations in Firestore match the specification document.
