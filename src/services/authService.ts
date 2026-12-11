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
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { disconnectGoogleWorkspace } from '../config/workspaceOAuth';
import { ADMIN_ACCESS_DENIED_MESSAGE, isAuthorizedAdminEmail } from '../utils/adminAuth';
import { ensureUserProfile } from './userService';

async function applyAuthPersistence(rememberMe: boolean): Promise<void> {
  if (!auth) return;
  try {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  } catch {
    // Gracefully continue with default persistence in restricted iframe environments
  }
}

export async function completeGoogleRedirectIfPending(): Promise<User | null> {
  if (!isFirebaseConfigured || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      void ensureUserProfile(result.user).catch(() => {});
      return result.user;
    }
    return null;
  } catch (err: unknown) {
    console.warn('Google redirect sign-in check failed:', err);
    return null;
  }
}

const MISSING_FIREBASE_SECRET_MESSAGE =
  'Firebase API key secret is not loaded yet. Save your Firebase Web API key as FIREBASE_API_KEY (or VITE_FIREBASE_API_KEY) in Settings → Secrets (and Vercel Environment Variables), then restart or redeploy.';

export async function signInWithGoogle(
  rememberMe = true,
  options?: { skipProfileSync?: boolean }
): Promise<User | null> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(MISSING_FIREBASE_SECRET_MESSAGE);
  }
  await applyAuthPersistence(rememberMe);
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (!options?.skipProfileSync) {
      void ensureUserProfile(result.user).catch(() => {});
    }
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked') {
      const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;
      if (isTopLevelWindow) {
        // On standalone domains (e.g. Vercel), redirect avoids browser popup blockers cleanly
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw new Error(
        'Your browser blocked the Google sign-in popup. Please allow popups for this site in your browser address bar and try again.'
      );
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      throw new Error(
        `The domain "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google sign-in popup was closed before finishing. Please try again.');
    }
    throw err;
  }
}

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe = true
): Promise<User> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(MISSING_FIREBASE_SECRET_MESSAGE);
  }
  await applyAuthPersistence(rememberMe);
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    void ensureUserProfile(result.user).catch(() => {});
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not yet enabled in Firebase Console. Use "Sign in with Google" or enable Email/Password under Firebase Console → Authentication → Sign-in method.'
      );
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      const error = new Error(
        'Invalid email or password. If you have not linked this password to your Firebase account yet (or previously signed in with Google), verify once with Google below to activate this password.'
      ) as Error & { authCode?: string };
      error.authCode = code;
      throw error;
    }
    throw err;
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
    throw new Error('Firebase is not configured.');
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
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password registration is not yet enabled in Firebase Console. Please use "Sign in with Google" or enable Email/Password under Firebase Console → Authentication → Sign-in method.'
      );
    }
    throw err;
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  await disconnectGoogleWorkspace();
  if (auth) {
    await signOut(auth);
  }
}

export async function signInAdminWithGoogle(rememberMe = true): Promise<User | null> {
  const signedInUser = await signInWithGoogle(rememberMe, { skipProfileSync: true });
  if (signedInUser && !isAuthorizedAdminEmail(signedInUser.email)) {
    await logoutUser();
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  if (signedInUser) {
    void ensureUserProfile(signedInUser).catch(() => {});
  }
  return signedInUser;
}

export async function loginAdminWithEmail(
  email: string,
  password: string,
  rememberMe = true
): Promise<User> {
  if (!isAuthorizedAdminEmail(email)) {
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
  }
  return loginWithEmail(email, password, rememberMe);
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
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is disabled in Firebase Console. Open Firebase Console → Authentication → Sign-in method, enable Email/Password, and try again.'
      );
    }
    if (code === 'auth/weak-password') {
      throw new Error('Password is too weak. Please choose a password with at least 6 characters.');
    }
    throw err;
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
  if (!isAuthorizedAdminEmail(auth.currentUser.email)) {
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

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  return isAuthorizedAdminEmail(user.email);
}
