import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

// Google Workspace OAuth project provisioned via set_up_oauth (Google Sheets & Calendar scopes)
const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/calendar.events',
];

const workspaceOAuthConfig = {
  projectId: 'gen-lang-client-0635220678',
  appId: '1:308740131328:web:71221d9487c546a4ffe6e5',
  apiKey: 'AIzaSyDhi9yrPD_zqyYzpoTRoRK-RgBXKupDMtY',
  authDomain: 'gen-lang-client-0635220678.firebaseapp.com',
  storageBucket: 'gen-lang-client-0635220678.firebasestorage.app',
  messagingSenderId: '308740131328',
};

const WORKSPACE_APP_NAME = 'workspace-oauth-client';

function getWorkspaceApp() {
  const existing = getApps().find((a) => a.name === WORKSPACE_APP_NAME);
  if (existing) return existing;
  return initializeApp(workspaceOAuthConfig, WORKSPACE_APP_NAME);
}

let workspaceAuthInstance: ReturnType<typeof getAuth> | null = null;
let workspaceProviderInstance: GoogleAuthProvider | null = null;

// Strictly in-memory token cache (never persisted to localStorage or sessionStorage)
let cachedWorkspaceToken: string | null = null;
let workspaceUserEmail: string | null = null;
let isSigningInWorkspace = false;

function getWorkspaceAuth() {
  if (!workspaceAuthInstance) {
    workspaceAuthInstance = getAuth(getWorkspaceApp());
    onAuthStateChanged(workspaceAuthInstance, (user: User | null) => {
      if (!user && !isSigningInWorkspace) {
        cachedWorkspaceToken = null;
        workspaceUserEmail = null;
      }
    });
  }
  return workspaceAuthInstance;
}

function getWorkspaceProvider() {
  if (!workspaceProviderInstance) {
    workspaceProviderInstance = new GoogleAuthProvider();
    WORKSPACE_SCOPES.forEach((scope) => workspaceProviderInstance!.addScope(scope));
    workspaceProviderInstance.setCustomParameters({ prompt: 'consent' });
  }
  return workspaceProviderInstance;
}

export function getWorkspaceAccessToken(): string | null {
  return cachedWorkspaceToken;
}

export function getWorkspaceUserEmail(): string | null {
  return workspaceUserEmail;
}

export async function connectGoogleWorkspace(): Promise<{
  accessToken: string;
  email: string | null;
}> {
  try {
    isSigningInWorkspace = true;
    const result = await signInWithPopup(getWorkspaceAuth(), getWorkspaceProvider());
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Workspace access token. Please try again.');
    }
    cachedWorkspaceToken = credential.accessToken;
    workspaceUserEmail = result.user.email;
    return {
      accessToken: cachedWorkspaceToken,
      email: workspaceUserEmail,
    };
  } finally {
    isSigningInWorkspace = false;
  }
}

export async function disconnectGoogleWorkspace(): Promise<void> {
  cachedWorkspaceToken = null;
  workspaceUserEmail = null;
  if (!workspaceAuthInstance) return;
  try {
    await workspaceAuthInstance.signOut();
  } catch {
    // Ignore sign-out errors if not signed in
  }
}

export const CONFIGURED_WORKSPACE_SCOPES = WORKSPACE_SCOPES;
