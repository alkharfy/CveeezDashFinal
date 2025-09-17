# Flutter Firebase Environment Setup

This document outlines the setup for handling multiple Firebase environments (development and production) within the Flutter application.

## 1. Environment Configuration

The key to managing separate environments is to have distinct Firebase projects for development (\`dev\`) and production (\`prod\`). This ensures data isolation and prevents accidental data corruption.

### Firebase Options

The file \`lib/firebase_options.dart\` contains the Firebase configurations for both environments. You will need to replace the placeholder values with the actual credentials from your Firebase projects.

**Example:**

```dart
// lib/firebase_options.dart

import 'package:firebase_core/firebase_core.dart';

class FirebaseOptionsDev {
  static const FirebaseOptions options = FirebaseOptions(
    apiKey: 'YOUR_DEV_API_KEY',
    authDomain: 'your-dev-project.firebaseapp.com',
    projectId: 'your-dev-project',
    storageBucket: 'your-dev-project.appspot.com',
    messagingSenderId: 'YOUR_DEV_SENDER_ID',
    appId: 'YOUR_DEV_APP_ID',
  );
}

class FirebaseOptionsProd {
  static const FirebaseOptions options = FirebaseOptions(
    apiKey: 'YOUR_PROD_API_KEY',
    authDomain: 'your-prod-project.firebaseapp.com',
    projectId: 'your-prod-project',
    storageBucket: 'your-prod-project.appspot.com',
    messagingSenderId: 'YOUR_PROD_SENDER_ID',
    appId: 'YOUR_PROD_APP_ID',
  );
}
```

### Environment Selection

The active environment is determined at build time using the \`--dart-define\` flag. This sets an \`APP_ENV\` variable that our application uses to select the correct Firebase options.

**Example build commands:**

*   **Development:** \`flutter run --dart-define=APP_ENV=dev\`
*   **Production:** \`flutter run --dart-define=APP_ENV=prod --release\`

## 2. Environment Indicator

To prevent accidental cross-writes and make it clear which environment is currently running, a prominent banner is displayed at the top of the app when running in the \`dev\` environment. This is handled by the \`EnvironmentBanner\` widget in \`lib/env.dart\`.

This banner is intentionally difficult to ignore to ensure developers are always aware of the active environment.
