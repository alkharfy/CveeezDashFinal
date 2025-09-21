
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { db, auth } from './firebase';
import { doc, setDoc, serverTimestamp, collection } from 'firebase/firestore';


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const createMinimalTask = async ({
  designerId,
  moderatorId,
  clientName,
}: {
  designerId: string;
  moderatorId: string;
  clientName: string;
}): Promise<string> => {
  const uid = auth.currentUser?.uid || 'system';
  const docRef = doc(collection(db, 'tasks'));
  await setDoc(docRef, {
    assignees: { designerId, moderatorId },
    client: { name: clientName },
    status: 'new',
    createdAt: serverTimestamp(),
    createdBy: uid,
  });
  return docRef.id;
};
