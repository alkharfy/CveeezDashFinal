
# Operational Runbook for CVEEEZ Dash

This runbook provides instructions for common administrative tasks and basic incident response.

## 1. Role Management

**Responsibility**: Admin

**Procedure**:
1.  **Using the App**: (If an admin UI is built) Navigate to the user management screen, select the user, and change their role from the dropdown menu.
2.  **Using the Callable Function**: An admin can invoke the `setUserRole` callable function with the target user's UID and the desired role.
    -   **Example Payload**: `{ "uid": "USER_UID_HERE", "role": "moderator" }`

## 2. FCM Token Maintenance

**Responsibility**: Automated

**Procedure**: The system is designed for lazy cleanup. When the backend fails to send a push notification to a specific device token, it automatically removes that token from the user's `fcmTokens` array in Firestore. No manual intervention is typically required.

## 3. Incident Response

### Symptom: "Permission Denied" Errors

**Diagnosis**:
1.  Check the user's reported role via the in-app diagnostic banner.
2.  Verify the user's custom claim in the Firebase Authentication console.
3.  Verify the `role` field in the user's document in the Firestore console.
4.  If the claim and Firestore role are inconsistent, a function may have failed.

**Resolution**:
1.  An Admin must use the `setUserRole` callable function to re-synchronize the role. This will update both the custom claim and the Firestore document, resolving the inconsistency.

### Symptom: Queries Failing Due to Missing Index

**Diagnosis**:
1.  The app's UI should display a message indicating a missing index.
2.  Check the device logs or Firebase Functions logs for an error message that includes a link to create the required index.

**Resolution**:
1.  Click the link from the Firebase error log to auto-generate the composite index in the Firebase Console.
2.  Alternatively, manually create the index as specified in `indexes.md`.
3.  The app should begin functioning correctly once the index is built (this may take a few minutes).

    