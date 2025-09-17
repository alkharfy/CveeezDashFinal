
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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
const db = getFirestore(app);

export { app, auth, db };
