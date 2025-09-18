
import { https, auth } from "firebase-functions";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

initializeApp({
  credential: applicationDefault(),
});

exports.setRole = https.onCall(async (data, context) => {
  // Ensure the caller is an admin.
  if (context.auth?.token.role !== "admin") {
    throw new https.HttpsError(
      "permission-denied",
      "Must be an administrative user to set role."
    );
  }

  const { uid, role } = data;

  if (!uid || !role) {
    throw new https.HttpsError(
      "invalid-argument",
      "The function must be called with two arguments 'uid' and 'role'."
    );
  }

  try {
    // Set custom user claims
    await getAuth().setCustomUserClaims(uid, { role });

    // Update the user's role in Firestore
    const db = getFirestore();
    await db.collection("users").doc(uid).set({ role }, { merge: true });

    return {
      message: `Success! User ${uid} has been made an ${role}.`,
    };
  } catch (error) {
    console.error(error);
    throw new https.HttpsError(
      "internal",
      "An error occurred while setting the user role."
    );
  }
});
