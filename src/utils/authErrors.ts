export interface MappedAuthError {
  code: string;
  message: string;
  shouldFallbackToRedirect: boolean;
  canLinkPassword: boolean;
}

export function extractFirebaseErrorCode(err: unknown): string {
  if (!err || typeof err !== 'object') return '';
  const maybe = err as { code?: unknown; authCode?: unknown };
  if (typeof maybe.code === 'string') return maybe.code;
  if (typeof maybe.authCode === 'string') return maybe.authCode;
  return '';
}

export function shouldUseRedirectFallback(
  code: string,
  isTopLevelWindow: boolean
): boolean {
  return (
    isTopLevelWindow &&
    (code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment')
  );
}

export function mapFirebaseAuthError(
  err: unknown,
  options?: { host?: string; mode?: 'google' | 'email' }
): MappedAuthError {
  const code = extractFirebaseErrorCode(err);
  const host = options?.host || 'this domain';
  const mode = options?.mode || 'google';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `The domain "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`,
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          mode === 'google'
            ? 'Google Sign-In is currently disabled in Firebase Console. Enable Google under Firebase Console → Authentication → Sign-in method.'
            : 'Email/Password sign-in is currently disabled in Firebase Console. Enable Email/Password under Firebase Console → Authentication → Sign-in method.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.',
        shouldFallbackToRedirect: true,
        canLinkPassword: false,
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Google sign-in window was closed before completing authentication. Please try again.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Another sign-in request was already in progress. Please wait a moment and try again.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Network error while connecting to Firebase Authentication. Check your internet connection or ad-blocker and try again.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/invalid-api-key':
      return {
        code,
        message:
          'Firebase API key is invalid. Verify VITE_FIREBASE_API_KEY in your deployment Environment Variables and redeploy.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/internal-error':
      return {
        code,
        message:
          'Firebase Authentication encountered an internal error. Ensure third-party cookies/popups are allowed for Google sign-in and your Firebase project authDomain is configured correctly.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message:
          'Invalid email or password. If you have not linked this password to your Firebase account yet (or previously signed in with Google), verify once with Google below to activate this password.',
        shouldFallbackToRedirect: false,
        canLinkPassword: true,
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Too many failed authentication attempts. Please wait a few minutes before trying again.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'An account already exists with this email using a different sign-in method. Please sign in with your original provider.',
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    default: {
      const fallbackMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Authentication failed. Please try again.';
      return {
        code,
        message: fallbackMessage,
        shouldFallbackToRedirect: false,
        canLinkPassword: false,
      };
    }
  }
}

export function hasAdminCustomClaim(
  claims: Record<string, unknown> | null | undefined
): boolean {
  if (!claims) return false;
  if (claims.admin === true) return true;
  return claims.role === 'admin' || claims.role === 'super_admin';
}

export function hasAdminRegistryRole(role: unknown): boolean {
  return role === 'admin' || role === 'super_admin';
}
