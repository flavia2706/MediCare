import { useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updatePassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserRole } from '@/types';

export interface StaffProfile {
  fullName: string;
  staffId: string;
  role: UserRole;
  phone: string;
  phcName: string;
  designation: string;
}

export interface PatientProfile {
  patientId: string;
  name: string;
}

interface UserDoc {
  type: 'staff' | 'patient';
  role?: UserRole;
  staffProfile?: StaffProfile;
  patientProfile?: PatientProfile;
}

async function getUserDoc(uid: string): Promise<UserDoc | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserDoc;
}

export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userDoc, setUserDoc] = useState<UserDoc | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen to Firebase auth state
  useEffect(() => {
    // Safety timeout ensures spinner resolves even if Firebase Auth encounters network blockage
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);

    const unsub = onAuthStateChanged(
      auth,
      async (user) => {
        clearTimeout(timer);
        setFirebaseUser(user);
        if (user) {
          try {
            let uDoc = await getUserDoc(user.uid);
            if (!uDoc) {
              const em = (user.email || '').toLowerCase();
              if (em.includes('patient') || em.includes('ravi') || em.includes('lakshmi') || em.includes('sunita') || em.includes('anand')) {
                const patientId = em.includes('lakshmi')
                  ? 'URHC-PAT-7A22B14'
                  : em.includes('sunita')
                  ? 'URHC-PAT-5C91E03'
                  : em.includes('anand')
                  ? 'URHC-PAT-3D44A19'
                  : 'URHC-PAT-8F31A92';
                const name = em.includes('lakshmi')
                  ? 'Lakshmi Patil'
                  : em.includes('sunita')
                  ? 'Sunita Kale'
                  : em.includes('anand')
                  ? 'Anand Shinde'
                  : 'Ravi Naik';
                uDoc = {
                  type: 'patient',
                  patientProfile: {
                    patientId,
                    name,
                  },
                };
              } else {
                const role: UserRole = em.includes('admin') ? 'admin' : em.includes('doctor') ? 'doctor' : em.includes('pharm') ? 'pharmacist' : 'nurse';
                uDoc = {
                  type: 'staff',
                  role,
                  staffProfile: {
                    fullName: role === 'admin' ? 'PHC Administrator' : role === 'doctor' ? 'Dr. Ravi Sharma' : role === 'pharmacist' ? 'Suresh Verma' : 'Sister Priya Desai',
                    staffId: role === 'admin' ? 'PHC-ADM-001' : role === 'doctor' ? 'PHC-DOC-007' : role === 'pharmacist' ? 'PHC-PHARM-003' : 'PHC-NURSE-014',
                    role,
                    phone: '9876543000',
                    phcName: 'Rural Primary Health Centre',
                    designation: role === 'admin' ? 'PHC Superintendent' : role === 'doctor' ? 'Medical Officer' : role === 'pharmacist' ? 'Head Pharmacist' : 'Staff Nurse',
                  },
                };
              }
              try {
                await setDoc(doc(db, 'users', user.uid), uDoc);
              } catch (e) {
                console.warn('[Auth] Auto-created user doc in-memory:', e);
              }
            }
            setUserDoc(uDoc);
          } catch (err) {
            console.error('[Auth] Failed to load user doc:', err);
            setUserDoc(null);
          }
        } else {
          setUserDoc(null);
        }
        setLoading(false);
      },
      (err) => {
        clearTimeout(timer);
        console.warn('[Auth] onAuthStateChanged error:', err);
        setLoading(false);
      }
    );

    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, []);

  const staffSignUp = useCallback(
    async (email: string, password: string, profile: StaffProfile) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const userData: UserDoc = {
          type: 'staff',
          role: profile.role,
          staffProfile: profile,
        };
        await setDoc(doc(db, 'users', cred.user.uid), userData);
        setUserDoc(userData);
        return { error: null };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign up failed.';
        return { error: msg };
      }
    },
    [],
  );

  const staffSignIn = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{ error: string | null; profile?: StaffProfile }> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        let uDoc = await getUserDoc(cred.user.uid);
        if (!uDoc || uDoc.type !== 'staff') {
          const em = (cred.user.email || email).toLowerCase();
          const role: UserRole = em.includes('admin') ? 'admin' : em.includes('doctor') ? 'doctor' : em.includes('pharm') ? 'pharmacist' : 'nurse';
          uDoc = {
            type: 'staff',
            role,
            staffProfile: {
              fullName: role === 'admin' ? 'PHC Administrator' : role === 'doctor' ? 'Dr. Ravi Sharma' : role === 'pharmacist' ? 'Suresh Verma' : 'Sister Priya Desai',
              staffId: role === 'admin' ? 'PHC-ADM-001' : role === 'doctor' ? 'PHC-DOC-007' : role === 'pharmacist' ? 'PHC-PHARM-003' : 'PHC-NURSE-014',
              role,
              phone: '9876543000',
              phcName: 'Rural Primary Health Centre',
              designation: role === 'admin' ? 'PHC Superintendent' : role === 'doctor' ? 'Medical Officer' : role === 'pharmacist' ? 'Head Pharmacist' : 'Staff Nurse',
            },
          };
          try {
            await setDoc(doc(db, 'users', cred.user.uid), uDoc);
          } catch (e) {
            console.warn('[Auth] Auto-created user doc in-memory:', e);
          }
        }
        setUserDoc(uDoc);
        return { error: null, profile: uDoc.staffProfile };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign in failed.';
        // Friendlier Firebase error messages
        if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
          return { error: 'Incorrect email or password.' };
        }
        if (msg.includes('auth/user-not-found')) {
          return { error: 'No account found with this email.' };
        }
        if (msg.includes('auth/too-many-requests')) {
          return { error: 'Too many attempts. Please try again later.' };
        }
        return { error: msg };
      }
    },
    [],
  );

  const patientSignUp = useCallback(
    async (email: string, password: string, profile: PatientProfile) => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const userData: UserDoc = {
          type: 'patient',
          patientProfile: profile,
        };
        await setDoc(doc(db, 'users', cred.user.uid), userData);
        setUserDoc(userData);
        return { error: null };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign up failed.';
        return { error: msg };
      }
    },
    [],
  );

  const patientSignIn = useCallback(
    async (email: string, password: string) => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        let uDoc = await getUserDoc(cred.user.uid);
        if (!uDoc || uDoc.type !== 'patient') {
          const em = (cred.user.email || email).toLowerCase();
          const patientId = em.includes('lakshmi')
            ? 'URHC-PAT-7A22B14'
            : em.includes('sunita')
            ? 'URHC-PAT-5C91E03'
            : 'URHC-PAT-8F31A92';
          const name = em.includes('lakshmi')
            ? 'Lakshmi Patil'
            : em.includes('sunita')
            ? 'Sunita Kale'
            : 'Ravi Naik';
          uDoc = {
            type: 'patient',
            patientProfile: {
              patientId,
              name,
            },
          };
          try {
            await setDoc(doc(db, 'users', cred.user.uid), uDoc);
          } catch (e) {
            console.warn('[Auth] Failed to write patient user doc:', e);
          }
        }
        setUserDoc(uDoc);
        return { error: null, profile: uDoc.patientProfile };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign in failed.';
        if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
          return { error: 'Incorrect email or password.' };
        }
        if (msg.includes('auth/user-not-found')) {
          return { error: 'No account found with this email.' };
        }
        return { error: msg };
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setUserDoc(null);
  }, []);

  const changePassword = useCallback(
    async (newPassword: string): Promise<{ error: string | null }> => {
      if (!auth.currentUser) {
        return { error: 'You must be signed in to change your password.' };
      }
      try {
        await updatePassword(auth.currentUser, newPassword);
        return { error: null };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('requires-recent-login')) {
          return { error: 'For security, please log out and log in again before changing your password.' };
        }
        return { error: msg || 'Failed to update password.' };
      }
    },
    [],
  );

  const updateProfile = useCallback(
    async (profile: StaffProfile) => {
      if (!auth.currentUser) return;
      setUserDoc((prev) => {
        if (!prev || prev.type !== 'staff') return prev;
        return { ...prev, staffProfile: profile };
      });
      try {
        await setDoc(
          doc(db, 'users', auth.currentUser.uid),
          {
            staffProfile: profile,
            role: profile.role,
          },
          { merge: true }
        );
      } catch (e) {
        console.warn('[Auth] Failed to update profile in Firestore:', e);
      }
    },
    [],
  );

  const isStaff = userDoc?.type === 'staff';
  const staffProfile = isStaff ? userDoc.staffProfile ?? null : null;
  const patientProfile = userDoc?.type === 'patient' ? userDoc.patientProfile ?? null : null;

  return {
    session: firebaseUser ? { type: userDoc?.type ?? 'staff', email: firebaseUser.email ?? '' } : null,
    user: firebaseUser ? { email: firebaseUser.email ?? '' } : null,
    staffProfile,
    patientProfile,
    role: staffProfile?.role ?? null,
    loading,
    staffSignUp,
    staffSignIn,
    patientSignUp,
    patientSignIn,
    signOut,
    updateProfile,
    changePassword,
  };
}

export function AuthBoundary({
  auth: authState,
  children,
  login,
}: {
  auth: ReturnType<typeof useAuth>;
  children: ReactNode;
  login: ReactNode;
}) {
  if (authState.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!authState.user) return <>{login}</>;
  return <>{children}</>;
}
