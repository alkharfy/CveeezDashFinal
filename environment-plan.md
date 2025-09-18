# Environment Separation Plan for CVEEEZ Dash

## 1. Firebase Projects

*   **Development:** `cveeez-dash-dev` (or similar)
*   **Production:** `cveeez-dash-prod` (or similar)

## 2. Credentials Segregation

*   The Flutter app will be configured to use the appropriate `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) for each environment. This can be managed using Flutter flavors or a similar environment-specific configuration.

## 3. Deploy Order of Operations

1.  **Development:**
    *   Develop and test new features against the `dev` project.
    *   Use the Firebase Emulator Suite for local development.
2.  **Staging/QA:**
    *   Deploy the backend (Firestore rules, Functions, etc.) to the `dev` project.
    *   Build a QA version of the Flutter app pointed at the `dev` project.
    *   Perform testing and get sign-off.
3.  **Production:**
    *   Deploy the backend to the `prod` project.
    *   Build and release the production version of the app pointed at the `prod` project.
