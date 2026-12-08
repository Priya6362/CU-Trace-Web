import { useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

export function useAuth() {  // Named export - NOT default
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUserProfile(userDoc.data());
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  };

  const signup = async (email, password, name, role, regNo, block) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const userData = {
      uid: result.user.uid,
      name,
      email,
      role,
      regNo,
      block: block || '',
      createdAt: Date.now()
    };
    await setDoc(doc(db, 'users', result.user.uid), userData);
    return result.user;
  };

  const logout = async () => {
    await signOut(auth);
  };

  return { user, userProfile, loading, login, signup, logout };
}