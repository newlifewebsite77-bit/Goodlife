import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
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
      await ensureUserProfile(result.user);
      return result.user;
    }
    return null;
  } catch (err: unknown) {
    console.warn('Google redirect sign-in check failed:', err);
    return null;
  }
}

export async function signInWithGoogle(rememberMe = true): Promise<User | null> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Please verify firebase-applet-config.json.');
  }
  await applyAuthPersistence(rememberMe);
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(result.user);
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
    throw new Error('Firebase is not configured.');
  }
  await applyAuthPersistence(rememberMe);
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserProfile(result.user);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not yet enabled in Firebase Console. Use "Sign in with Google" or enable Email/Password under Firebase Console → Authentication → Sign-in method.'
      );
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      throw new Error('Invalid email or password. If you previously signed in with Google, please use "Sign in with Google" or click "Forgot / Set password?" below.');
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
    await ensureUserProfile(result.user, {
      fullName: fullName.trim(),
      phone: phone.trim(),
    });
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
  const signedInUser = await signInWithGoogle(rememberMe);
  if (signedInUser && !isAuthorizedAdminEmail(signedInUser.email)) {
    await logoutUser();
    throw new Error(ADMIN_ACCESS_DENIED_MESSAGE);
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

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  return isAuthorizedAdminEmail(user.email);
}
