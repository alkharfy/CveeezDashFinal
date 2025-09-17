
# App Check Enforcement Plan for CVEEEZ Dash

This document outlines the strategy for implementing and enforcing Firebase App Check to protect backend resources.

## 1. Environment Strategy

- **Development Project (`cveeez-dash-dev`)**: App Check will be configured but **not enforced**. This allows for easier testing with emulators and unregistered app instances. A debug provider will be used for emulators/simulators.
- **Production Project (`cveeez-dash-prod`)**: App Check will be **enforced** on all specified services. Only requests from valid, attested app instances will be allowed.

## 2. Provider Configuration

- **Android**: Use the **Play Integrity** provider.
- **iOS**: Use the **App Attest** provider.
- **Web**: Use the **reCAPTCHA v3** provider. You will need to provide your reCAPTCHA v3 site keys in the Firebase Console for each environment.

## 3. Service Enforcement

App Check enforcement must be enabled for the following Firebase services in the **production project**:

1.  **Cloud Firestore**: To protect against database abuse and unauthorized queries.
2.  **Cloud Functions**: To ensure only authenticated app clients can invoke callable and HTTPS functions.
3.  **Cloud Storage**: To prevent unauthorized file access, uploads, and downloads.
4.  **Cloud Messaging**: While not directly enforced via App Check, ensuring Functions that send messages are protected is key.

## 4. Implementation Steps

1.  **Integrate SDK**: Add the Firebase App Check SDK to the Next.js application.
2.  **Initialize App Check**: In the app's Firebase initialization code, activate App Check with the reCAPTCHA v3 provider.
3.  **Configure Debug Tokens (Development)**: For testing on local machines or specific unverified environments, generate debug tokens and add them to the App Check settings in the `dev` Firebase project.
4.  **Register App Attestation Providers**: Register the correct providers (Play Integrity, App Attest, reCAPTCHA v3) in the Firebase console for both projects.
5.  **Enforce in Console (Production)**: Once the app is released and usage has stabilized, navigate to the App Check section of the `prod` Firebase Console and click "Enforce" for each service listed above. Monitor for any unexpected increases in unverified requests.
