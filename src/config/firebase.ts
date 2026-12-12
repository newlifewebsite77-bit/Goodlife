import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

export interface FirebaseConfigShape {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

const rawDatabaseId = (import.meta.env.VITE_FIREBASE_DATABASE_ID || '').trim();
const normalizedDatabaseId =
  !rawDatabaseId || rawDatabaseId.toLowerCase() === '(default)' || rawDatabaseId.toLowerCase() === 'default'
    ? ''
    : rawDatabaseId;

const resolvedProjectId =
  (import.meta.env.VITE_FIREBASE_PROJECT_ID || 'goodscanimaging').trim();

const config: FirebaseConfigShape = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${resolvedProjectId}.firebaseapp.com`).trim(),
  projectId: resolvedProjectId,
  storageBucket:
    (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${resolvedProjectId}.firebasestorage.app`).trim(),
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '11886348553').trim(),
  appId:
    (import.meta.env.VITE_FIREBASE_APP_ID || '1:11886348553:web:7024092635a0b23c84ebd8').trim(),
  firestoreDatabaseId: normalizedDatabaseId,
};

export const FIREBASE_PROJECT_ID = config.projectId || 'goodscanimaging';
export const FIREBASE_AUTH_DOMAIN = config.authDomain || `${FIREBASE_PROJECT_ID}.firebaseapp.com`;

export const isFirebaseConfigured = Boolean(
  config.apiKey &&
    config.projectId &&
    config.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let storageInstance: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  const existingDefaultApp = getApps().find((candidate) => candidate.name === '[DEFAULT]');
  app = existingDefaultApp ?? initializeApp(config);
  dbInstance = config.firestoreDatabaseId
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);
  // Configure browserLocalPersistence synchronously at Auth creation so getRedirectResult,
  // onAuthStateChanged, and signInWithPopup never race against an async setPersistence call.
  try {
    authInstance = initializeAuth(app, {
      persistence: [
        browserLocalPersistence,
        indexedDBLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    authInstance = getAuth(app);
  }
  if (config.storageBucket) {
    storageInstance = getStorage(app);
  }
}

export const firebaseApp = app;
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const storage = storageInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export type FirestoreConnectionState = 'checking' | 'connected' | 'offline' | 'unconfigured';

export let firestoreConnectionState: FirestoreConnectionState =
  isFirebaseConfigured ? 'checking' : 'unconfigured';

const connectionListeners = new Set<(state: FirestoreConnectionState) => void>();

function setConnectionState(next: FirestoreConnectionState) {
  firestoreConnectionState = next;
  connectionListeners.forEach((listener) => listener(next));
}

export function subscribeFirestoreConnection(
  listener: (state: FirestoreConnectionState) => void
): () => void {
  connectionListeners.add(listener);
  listener(firestoreConnectionState);
  return () => {
    connectionListeners.delete(listener);
  };
}

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured || !dbInstance) {
    setConnectionState('unconfigured');
    return false;
  }
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    setConnectionState('connected');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      setConnectionState('offline');
      console.warn(
        `Firestore database '${config.firestoreDatabaseId || '(default)'}' is not reachable yet in project '${FIREBASE_PROJECT_ID}'. Create the Firestore database in Firebase Console to enable live data sync.`
      );
      return false;
    }
    // Permission-denied on non-existent test/connection still confirms live server reachability
    setConnectionState('connected');
    return true;
  }
}

void testConnection();
