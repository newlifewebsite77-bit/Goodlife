import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

export interface FirebaseConfigShape {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
}

const config = firebaseConfig as FirebaseConfigShape;

export const isFirebaseConfigured = Boolean(
  config &&
    config.apiKey &&
    config.projectId &&
    config.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let storageInstance: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
  // CRITICAL: Pass firestoreDatabaseId from firebase-applet-config.json
  dbInstance = config.firestoreDatabaseId
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);
  authInstance = getAuth(app);
  if (config.storageBucket) {
    storageInstance = getStorage(app);
  }
}

export const firebaseApp = app;
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const storage = storageInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export let firestoreConnectionState: 'checking' | 'connected' | 'offline' | 'unconfigured' =
  isFirebaseConfigured ? 'checking' : 'unconfigured';

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured || !dbInstance) {
    firestoreConnectionState = 'unconfigured';
    return false;
  }
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    firestoreConnectionState = 'connected';
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      firestoreConnectionState = 'offline';
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission-denied on non-existent test/connection still confirms live server reachability
    firestoreConnectionState = 'connected';
    return true;
  }
}

void testConnection();
