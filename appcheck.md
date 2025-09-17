# App Check Enforcement Plan for CVEEEZ Dash

This document outlines the strategy for implementing and enforcing Firebase App Check to protect backend resources.

## 1. Environment Strategy

- **Development Project**: App Check will be configured but **not enforced**. This allows for easier testing with emulators and unregistered devices. Debug providers will be used.
- **Production Project**: App Check will be **enforced** on all specified services. Only requests from valid, attested app instances will be allowed.

## 2. Provider Configuration

- **Android**: Use the **Play Integrity** provider.
- **iOS**: Use the **App Attest** provider.
- **Web**: Use the **reCAPTCHA v3** provider. You will need to provide your reCAPTCHA v3 site key in the Firebase Console.

## 3. Service Enforcement

App Check enforcement must be enabled for the following Firebase services in the **production project**:

1.  **Cloud Firestore**: To protect against database abuse.
2.  **Cloud Functions**: To ensure only authenticated app clients can invoke callable functions.
3.  **Cloud Storage**: To prevent unauthorized file access and uploads.

## 4. Implementation Steps

1.  **Integrate SDK**: Add the Firebase App Check SDK to the Flutter application.
2.  **Initialize App Check**: In the app's initialization code, activate App Check with the appropriate providers for each platform.
3.  **Configure Debug Tokens (Development)**: For testing on simulators/emulators, generate debug tokens and add them to the App Check settings in the development Firebase project.
4.  **Enforce in Console (Production)**: Once the app is released and usage has stabilized, navigate to the App Check section of the production Firebase Console and click "Enforce" for each service listed above. Monitor for any unexpected increases in unverified requests.