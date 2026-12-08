import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAG6HTi_a59_czhvoBvVWbX2zhnv3pqKO4",
  authDomain: "cutrace-336db.firebaseapp.com",
  projectId: "cutrace-336db",
  storageBucket: "cutrace-336db.firebasestorage.app",
  messagingSenderId: "767455269667",
  appId: "1:767455269667:android:b31bc7af3faa6ea9773296"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;