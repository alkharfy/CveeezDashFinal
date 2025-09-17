
# Environment Separation Plan for CVEEEZ Dash

This document details the strategy for maintaining separate development and production environments to ensure a safe and stable release process.

## 1. Firebase Projects

Two distinct Firebase projects will be used:

1.  **`cveeez-dash-dev`**: For all development, testing, and staging activities.
2.  **`cveeez-dash-prod`**: For the live, production application used by end-users.

## 2. Credentials and Configuration

-   **Flutter App**: The app will be configured to use different `firebase_options.dart` files for development and production builds. This can be managed using Flutter flavors or environment variables.
-   **`google-services.json` (Android) & `GoogleService-Info.plist` (iOS)**: Separate versions of these files for each Firebase project must be included in the respective build flavors.
-   **Cloud Functions**: Environment configuration will be used to manage project-specific settings (e.g., API keys for third-party services) for each Firebase project.

## 3. Data Segregation

-   The `dev` project will contain test data, which can be reset or seeded as needed.
-   The `prod` project will contain live user data and must be handled with care.

## 4. Deployment Order of Operations

1.  **Develop**: All new features are developed against the Firebase Local Emulator Suite or the `dev` project.
2.  **Test**: Features are tested in a staging build of the Flutter app connected to the `dev` project.
3.  **Deploy Backend**:
    -   Deploy Firestore security rules, Cloud Functions, and Storage rules to the `prod` project.
    -   Create any new required Firestore indexes in the `prod` project's console.
4.  **Release App**: Release the production build of the Flutter app (configured for the `prod` project) to the app stores.
