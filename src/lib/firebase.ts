import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import {
  getFirestore,
  connectFirestoreEmulator,
  enableMultiTabIndexedDbPersistence,
  type Firestore,
} from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';

const env = (typeof import.meta !== 'undefined' && import.meta.env)
  ? import.meta.env
  : (process.env as unknown as Record<string, string | undefined>);

const rawApiKey = env?.VITE_FIREBASE_API_KEY as string | undefined;
const rawProjectId = env?.VITE_FIREBASE_PROJECT_ID as string | undefined;

export const isFirebaseConfigured = Boolean(
  rawApiKey &&
  rawApiKey.trim() !== '' &&
  rawApiKey !== 'your_api_key_here' &&
  !rawApiKey.startsWith('AIzaSyDemo')
);

// Fallback configuration prevents fatal initialization crashes when .env is not yet populated
const firebaseConfig = {
  apiKey: rawApiKey || 'AIzaSyDemoFallbackKeyForClientInit00000',
  authDomain: (env?.VITE_FIREBASE_AUTH_DOMAIN as string) || (rawProjectId ? `${rawProjectId}.firebaseapp.com` : 'healthcare-98f5f.firebaseapp.com'),
  projectId: rawProjectId || 'healthcare-98f5f',
  storageBucket: (env?.VITE_FIREBASE_STORAGE_BUCKET as string) || (rawProjectId ? `${rawProjectId}.appspot.com` : 'healthcare-98f5f.appspot.com'),
  messagingSenderId: (env?.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || '123456789012',
  appId: (env?.VITE_FIREBASE_APP_ID as string) || '1:123456789012:web:demoappfallback00',
};

if (!isFirebaseConfigured) {
  console.warn(
    '[Firebase] Real credentials not detected in .env file. ' +
    'Please set VITE_FIREBASE_* variables in your project root .env file. ' +
    'Visit https://console.firebase.google.com to get your Web App config.'
  );
}

export const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const functions: Functions = getFunctions(app);

// Enable offline persistence (best-effort, fails silently in unsupported environments)
enableMultiTabIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('[Firestore] Persistence failed: multiple tabs open.');
  } else if (err.code === 'unimplemented') {
    console.warn('[Firestore] Persistence not supported in this browser.');
  }
});

// Connect to emulators in development if requested
if (env?.DEV && env?.VITE_USE_EMULATORS === 'true') {
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    console.info('[Firebase] Connected to local emulators.');
  } catch (err) {
    console.warn('[Firebase] Emulator connection skipped or already initialized:', err);
  }
}
