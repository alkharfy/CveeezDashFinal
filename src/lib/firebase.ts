
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

const firebaseConfig = {
  "projectId": "studio-4677947251-dba96",
  "appId": "1:717725059834:web:02862a3f0c6486c0115743",
  "storageBucket": "studio-4677947251-dba96.firebasestorage.app",
  "apiKey": "AIzaSyDV3rVL5ERL-uVOfGCWOBP-gMO1a7R8ROI",
  "authDomain": "studio-4677947251-dba96.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "717725059834"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false,
});

const storage = getStorage(app);
const messaging = (typeof window !== 'undefined') ? getMessaging(app) : null;

if (typeof window !== 'undefined') {
  const appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider('6Ld-r_wpAAAAAJ2c_e0L2b-G9b5kL_AIx2f3e4d5'),
    isTokenAutoRefreshEnabled: true
  });
}


export { app, auth, db, storage, messaging };
