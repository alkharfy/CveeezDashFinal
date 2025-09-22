
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  serverTimestamp,
  Timestamp,
  doc,
  setDoc,
  getDocs,
  query,
  collection,
  where,
  Firestore
} from "firebase/firestore";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from "firebase/storage";
import { getMessaging } from "firebase/messaging";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

const firebaseConfig = {
  "projectId": "studio-4677947251-dba96",
  "appId": "1:717725059834:web:02862a3f0c6486c0115743",
  "storageBucket": "studio-4677947251-dba96.firebasestorage.app",
  "apiKey": "AIzaSyDV3rVL5ERL-uVOfGCWOBP-gMO1a7R8ROI",
  "authDomain": "studio-4677947251-dba96.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "717725059834"
};

let app: FirebaseApp;
let db: Firestore;

if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    db = initializeFirestore(app, {
        // This is necessary to connect to the correct database instance
        // if it's not in the default location.
        databaseId: "(default)",
    });
} else {
    app = getApp();
    db = getFirestore(app);
}

const auth = getAuth(app);
const storage = getStorage(app);
const messaging = (typeof window !== 'undefined') ? getMessaging(app) : null;

export const initializeAppCheckOnClient = () => {
  if (typeof window !== 'undefined') {
    // @ts-ignore
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider('6Lfj5M8rAAAAAAJua7AogPVxqhzDw0nhDTggcfne'),
      isTokenAutoRefreshEnabled: true
    });
  }
};

export {
  app,
  auth,
  db,
  storage,
  messaging,
  // firestore
  serverTimestamp,
  Timestamp,
  doc,
  setDoc,
  getDocs,
  query,
  collection,
  where,
  // storage
  ref,
  uploadBytes,
  getDownloadURL,
};
