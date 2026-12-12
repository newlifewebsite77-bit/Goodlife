import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getRedirectResult,
  linkWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  FIREBASE_AUTH_DOMAIN,
  googleProvider,
  isFirebaseConfigured,
} from '../config/firebase';
import { disconnectGoogleWorkspace } from '../config/workspaceOAuth';
import { ADMIN_ACCESS_DENIED_MESSAGE, isAuthorizedAdminEmail } from '../utils/adminAuth';
import {
  hasAdminCustomClaim,
  hasAdminRegistryRole,
  mapFirebaseAuthError,
  shouldUseRedirectFallback,
} from '../utils/authErrors';
import { logAuthEvent } from '../utils/authLogger';
import { ensureUserProfile } from './userService';

const PENDING_REDIRECT_INTENT_KEY = 'gsi_pending_google_redirect_intent';
type RedirectIntent = 'admin' | 'customer';

const MISSING_FIREBASE_SECRET_MESSAGE =
  'Firebase API key is not configured yet. Save VITE_FIREBASE_API_KEY in your deployment Environment Variables (and Settings → Secrets) and redeploy.';

// Concurrency guard prevents duplicate simultaneous Google login popups or redirects
let activeGoogleSignInPromise: Promise<User | null> | null = null;
let activeRedirectResolutionPromise: Promise<RedirectCompletionResult> | null = null;

export interface RedirectCompletionResult {
  user: User | null;
  error: string | null;
  intent: RedirectIntent | null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

function getCurrentHostname(): string {
  return typeof window !== 'undefined' ? window.location.hostname : 'this domain';
}

function isTopLevelBrowserWindow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

function setPendingRedirectIntent(intent: RedirectIntent): void {
  try {
    window.sessionStorage.setItem(PENDING_REDIRECT_INTENT_KEY, intent);
  } catch {
    // Ignore storage failures in restricted browser modes
  }
}

function consumePendingRedirectIntent(): RedirectIntent | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_REDIRECT_INTENT_KEY);
    window.sessionStorage.removeItem(PENDING_REDIRECT_INTENT_KEY);
    return raw === 'admin' || raw === 'customer' ? raw : null;
  } catch {
    return null;
  }
}

function createAuthError(message: string, code: string): Error & { authCode?: string } {
  const err = new Error(message) as Error & { authCode?: string };
  err.authCode = code;
  return err;
}

async function applyAuthPersistence(rememberMe: boolean): Promise<void> {
  if (!auth) return;
  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  } catch {
    // Gracefully continue with default persistence in restricted environments
  }
}

async function ensureAdminRegistryDoc(user: User): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.emailVerified || !user.email) return;
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      await setDoc(adminRef, {
        uid: user.uid,
        email: user.email.trim().toLowerCase(),
        role: 'super_admin',
        createdAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking: Firestore rules or offline state may defer admin registry seeding
  }
}

export async function checkIsAdmin(
  user: User | null,
  forceTokenRefresh = false
): Promise<boolean> {
  if (!user || !user.emailVerified) {
    if (user) {
      logAuthEvent('admin_authorization_checked', {
        uid: user.uid,
        emailVerified: false,
        isAdmin: false,
        source: 'unverified_email',
      });
    }
    return false;
  }

  // 1. Verify signed Firebase ID token custom claims (primary server-enforced mechanism)
  const tokenResult = await withTimeout(
    user.getIdTokenResult(forceTokenRefresh),
    5000,
    null
  );
  if (tokenResult && hasAdminCustomClaim(tokenResult.claims as Record<string, unknown>)) {
    logAuthEvent('admin_authorization_checked', {
      uid: user.uid,
      emailVerified: true,
      isAdmin: true,
      source: 'custom_claim',
    });
    return true;
  }

  // 2. Verify protected Firestore /admins/{uid} role document (zero self-escalation; bounded timeout)
  if (isFirebaseConfigured && db) {
    const adminSnap = await withTimeout(
      getDoc(doc(db, 'admins', user.uid)),
      4000,
      null
    );
    if (adminSnap && adminSnap.exists() && hasAdminRegistryRole(adminSnap.data()?.role)) {
      logAuthEvent('admin_authorization_checked', {
        uid: user.uid,
        emailVerified: true,
        isAdmin: true,
        source: 'admins_registry',
      });
      return true;
    }
  }

  // 3. Verified single-owner bootstrap (server-enforced in firestore.rules; seeds /admins/{uid})
  if (isAuthorizedAdminEmail(user.email)) {
    void ensureAdminRegistryDoc(user);
    logAuthEvent('admin_authorization_checked', {
      uid: user.uid,
      emailVerified: true,
      isAdmin: true,
      source: 'bootstrapped_owner',
    });
    return true;
  }

  logAuthEvent('admin_authorization_checked', {
    uid: user.uid,
    emailVerified: true,
    isAdmin: false,
    source: 'denied',
  });
  return false;
}

export async function completeGoogleRedirectIfPending(): Promise<RedirectCompletionResult> {
  if (!isFirebaseConfigured || !auth) {
    return { user: null, error: null, intent: null };
  }
  if (activeRedirectResolutionPromise) {
    return activeRedirectResolutionPromise;
  }

  activeRedirectResolutionPromise = (async (): Promise<RedirectCompletionResult> => {
    const intent = consumePendingRedirectIntent();
    try {
      const result = await getRedirectResult(auth);
      if (!result?.user) {
        if (intent && !auth.currentUser) {
          logAuthEvent('auth_error', {
            code: 'redirect/no-session',
            method: 'redirect',
            intent,
          });
          return {
            user: null,
            error:
              'Google sign-in returned without completing a session. If you are using Incognito or a browser blocking third-party cookies, please allow popups for this site or sign in from a standard browser window.',
            intent,
          };
        }
        return { user: null, error: null, intent };
      }

      logAuthEvent('auth_result_received', {
        method: 'redirect',
        providerId: result.providerId ?? 'google.com',
        hasUser: true,
        intent,
      });
      logAuthEvent('firebase_uid_received', {
        uid: result.user.uid,
        emailVerified: result.user.emailVerified,
        method: 'redirect',
      });

      if (intent === 'admin') {
        const authorized = await checkIsAdmin(result.user, true);
        if (!authorized) {
          await logoutUser();
          return { user: null, error: ADMIN_ACCESS_DENIED_MESSAGE, intent };
        }
      }

      void ensureUserProfile(result.user).catch(() => {});
      return { user: result.user, error: null, intent };
    } catch (err: unknown) {
      const mapped = mapFirebaseAuthError(err, {
        host: getCurrentHostname(),
        mode: 'google',
      });
      logAuthEvent('auth_error', {
        code: mapped.code || 'unknown',
        method: 'redirect',
        intent,
      });
      return { user: null, error: mapped.message, intent };
    } finally {
      activeRedirectResolutionPromise = null;
    }
  })();

  return activeRedirectResolutionPromise;
}

export async function signInWithGoogle(
  rememberMe = true,
  options?: { skipProfileSync?: boolean; redirectIntent?: RedirectIntent }
): Promise<User | null> {
  if (!isFirebaseConfigured || !auth) {
    throw createAuthError(MISSING_FIREBASE_SECRET_MESSAGE, 'auth/invalid-api-key');
  }
  if (activeGoogleSignInPromise) {
    return activeGoogleSignInPromise;
  }

  const runSignIn = async (): Promise<User | null> => {
    // Only adjust persistence asynchronously when session-only mode is explicitly requested;
    // browserLocalPersistence is configured synchronously at Auth init so signInWithPopup
    // preserves browser user-gesture activation.
    if (!rememberMe) {
      await applyAuthPersistence(false);
    }

    logAuthEvent('google_popup_opened', {
      authDomain: FIREBASE_AUTH_DOMAIN,
      host: getCurrentHostname(),
      method: 'popup',
    });

    try {
      const credential: UserCredential = await signInWithPopup(auth, googleProvider);
      logAuthEvent('auth_result_received', {
        method: 'popup',
        providerId: credential?.providerId ?? 'google.com',
        hasUser: Boolean(credential?.user),
      });

      if (!credential || !credential.user) {
        throw createAuthError(
          'Google sign-in completed without returning a Firebase user account. Please try again.',
          'auth/internal-error'
        );
      }

      logAuthEvent('firebase_uid_received', {
        uid: credential.user.uid,
        emailVerified: credential.user.emailVerified,
        method: 'popup',
      });

      if (!options?.skipProfileSync) {
        void ensureUserProfile(credential.user).catch(() => {});
      }
      return credential.user;
    } catch (err: unknown) {
      const mapped = mapFirebaseAuthError(err, {
        host: getCurrentHostname(),
        mode: 'google',
      });

      // Rescue COOP window.closed false-negatives where Firebase already hydrated auth.currentUser
      if (
        mapped.code === 'auth/popup-closed-by-user' ||
        mapped.code === 'auth/internal-error'
      ) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        if (auth.currentUser) {
          const recoveredUser = auth.currentUser;
          logAuthEvent('auth_result_received', {
            method: 'popup',
            hasUser: true,
            recovered: true,
          });
          logAuthEvent('firebase_uid_received', {
            uid: recoveredUser.uid,
            emailVerified: recoveredUser.emailVerified,
            method: 'popup',
            recovered: true,
          });
          if (!options?.skipProfileSync) {
            void ensureUserProfile(recoveredUser).catch(() => {});
          }
          return recoveredUser;
        }
      }

      if (shouldUseRedirectFallback(mapped.code, isTopLevelBrowserWindow())) {
        const intent = options?.redirectIntent ?? 'customer';
        setPendingRedirectIntent(intent);
        logAuthEvent('google_redirect_started', {
          authDomain: FIREBASE_AUTH_DOMAIN,
          host: getCurrentHostname(),
          intent,
          code: mapped.code,
        });
        await signInWithRedirect(auth, googleProvider);
        return null;
      }

      logAuthEvent('auth_error', {
        code: mapped.code || 'unknown',
        method: 'popup',
      });
      throw createAuthError(mapped.message, mapped.code);
    }
  };

  activeGoogleSignInPromise = runSignIn().finally(() => {
    activeGoogleSignInPromise = null;
  });

  return activeGoogleSignInPromise;
}

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe = true
): Promise<User> {
  if (!isFirebaseConfigured || !auth) {
    throw createAuthError(MISSING_FIREBASE_SECRET_MESSAGE, 'auth/invalid-api-key');
  }
  await applyAuthPersistence(rememberMe);
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    void ensureUserProfile(result.user).catch(() => {});
    return result.user;
  } catch (err: unknown) {
    const mapped = mapFirebaseAuthError(err, {
      host: getCurrentHostname(),
      mode: 'email',
    });
    throw createAuthError(mapped.message, mapped.code);
  }
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth?.currentUser) {
    throw new Error('No active signed-in session found.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUserSession(): Promise<User | null> {
  if (!auth?.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export async function registerWithEmail(
  fullName: string,
  phone: string,
  email: string,
  password: string
): Promise<User> {
  if (!isFirebaseConfigured || !auth) {
    throw createAuthError(MISSING_FIREBASE_SECRET_MESSAGE, 'auth/invalid-api-key');
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(result.user, { displayName: fullName.trim() });
    sendEmailVerification(result.user).catch(() => {});
    void ensureUserProfile(result.user, {
      fullName: fullName.trim(),
      phone: phone.trim(),
    }).catch(() => {});
    return result.user;
  } catch (err: unknown) {
    const mapped = mapFirebaseAuthError(err, {
      host: getCurrentHostname(),
      mode: 'email',
    });
    throw createAuthError(mapped.message, mapped.code);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw createAuthError(MISSING_FIREBASE_SECRET_MESSAGE, 'auth/invalid-api-key');
  }
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (err: unknown) {
    const mapped = mapFirebaseAuthError(err, {
      host: getCurrentHostname(),
      mode: 'email',
    });
    throw createAuthError(mapped.message, mapped.code);
  }
}

export async function logoutUser(): Promise<void> {
  await disconnectGoogleWorkspace();
  if (auth) {
    await signOut(auth);
  }
}

export async function signInAdminWithGoogle(rememberMe = true): Promise<User | null> {
  const signedInUser = await signInWithGoogle(rememberMe, {
    skipProfileSync: true,
    redirectIntent: 'admin',
  });
  if (!signedInUser) {
    return null;
  }
  const authorized = await checkIsAdmin(signedInUser, true);
  if (!authorized) {
    await logoutUser();
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  void ensureUserProfile(signedInUser).catch(() => {});
  return signedInUser;
}

export async function loginAdminWithEmail(
  email: string,
  password: string,
  rememberMe = true
): Promise<User> {
  const signedInUser = await loginWithEmail(email, password, rememberMe);
  if (signedInUser.emailVerified) {
    const authorized = await checkIsAdmin(signedInUser, true);
    if (!authorized) {
      await logoutUser();
      throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
    }
  } else if (!isAuthorizedAdminEmail(signedInUser.email)) {
    await logoutUser();
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  return signedInUser;
}

export async function requestAdminPasswordReset(email: string): Promise<void> {
  if (!isAuthorizedAdminEmail(email)) {
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  await requestPasswordReset(email);
}

async function linkOrUpdatePasswordForUser(
  user: User,
  newPassword: string
): Promise<'linked' | 'updated'> {
  if (!user.email) {
    throw new Error('Signed-in admin account does not have an email address.');
  }
  const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  try {
    if (hasPasswordProvider) {
      await updatePassword(user, newPassword);
      return 'updated';
    }
    const credential = EmailAuthProvider.credential(user.email, newPassword);
    await linkWithCredential(user, credential);
    return 'linked';
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/provider-already-linked' || code === 'auth/credential-already-in-use') {
      await updatePassword(user, newPassword);
      return 'updated';
    }
    const mapped = mapFirebaseAuthError(err, {
      host: getCurrentHostname(),
      mode: 'email',
    });
    if (code === 'auth/weak-password') {
      throw new Error('Password is too weak. Please choose a password with at least 6 characters.');
    }
    throw createAuthError(mapped.message, mapped.code);
  }
}

export async function verifyWithGoogleAndSetAdminPassword(
  newPassword: string,
  rememberMe = true
): Promise<{ user: User | null; action?: 'linked' | 'updated'; redirected?: boolean }> {
  if (newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  const signedInUser = await signInAdminWithGoogle(rememberMe);
  if (!signedInUser) {
    return { user: null, redirected: true };
  }
  const action = await linkOrUpdatePasswordForUser(signedInUser, newPassword);
  return { user: signedInUser, action };
}

export async function setOrUpdateCurrentAdminPassword(
  newPassword: string
): Promise<'linked' | 'updated'> {
  if (!isFirebaseConfigured || !auth?.currentUser) {
    throw new Error('You must be signed in as an administrator to update your password.');
  }
  const authorized = await checkIsAdmin(auth.currentUser);
  if (!authorized) {
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  if (newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  try {
    return await linkOrUpdatePasswordForUser(auth.currentUser, newPassword);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(auth.currentUser, googleProvider);
      return linkOrUpdatePasswordForUser(auth.currentUser, newPassword);
    }
    throw err;
  }
}
