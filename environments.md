
# Environment Separation Plan for CVEEEZ Dash

This document details the strategy for maintaining separate development and production environments to ensure a safe and stable release process.

## 1. Firebase Projects

Two distinct Firebase projects will be used:

1.  **`cveeez-dash-dev`**: For all development, testing, and staging activities.
2.  **`cveeez-dash-prod`**: For the live, production application used by end-users.

## 2. Credentials and Configuration

-   **Next.js App**: The app will use environment variables (`.env.local` for development, and hosting environment variables for production) to load the correct Firebase configuration (`firebaseConfig` object).
-   **Environment Indicator**: A visual indicator (e.g., a banner or a dot in the corner) will be displayed in the UI for non-production environments to prevent accidental data entry into the wrong system.

## 3. Data Segregation

-   The `dev` project will contain test data, which can be reset or seeded as needed.
-   The `prod` project will contain live user data and must be handled with care.

## 4. Deployment Order of Operations

1.  **Develop**: All new features are developed against the Firebase Local Emulator Suite or the `dev` project.
2.  **Test**: Features are tested in a staging deployment of the app connected to the `dev` project.
3.  **Deploy Backend**:
    -   Deploy Firestore security rules, Cloud Functions, and Storage rules to the `prod` project.
    -   Create any new required Firestore indexes in the `prod` project's console.
4.  **Release App**: Deploy the production build of the Next.js app, configured to connect to the `prod` project.
