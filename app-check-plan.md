# App Check Enforcement Plan for CVEEEZ Dash

## 1. Environments

*   **Development (`dev` project):** App Check will be configured but not enforced, allowing for easier testing with the emulator and unregistered devices.
*   **Production (`prod` project):** App Check will be fully enforced for all supported services.

## 2. Attestation Providers

*   **Android:** Play Integrity
*   **iOS:** DeviceCheck
*   **Web:** reCAPTCHA v3

## 3. Services to Enforce

App Check will be enforced on the following services in the production environment:

*   **Firestore**
*   **Cloud Functions**
*   **Cloud Storage**

## 4. Implementation Steps

1.  **Configure Projects:** Set up App Check in both the `dev` and `prod` Firebase projects.
2.  **Integrate SDKs:** Add the App Check SDK to the Flutter application.
3.  **Enforce:** In the Firebase console for the `prod` project, enable enforcement for the services listed above.
