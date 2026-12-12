import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFirebaseErrorCode,
  hasAdminCustomClaim,
  hasAdminRegistryRole,
  mapFirebaseAuthError,
  shouldUseRedirectFallback,
} from './authErrors';
import { sanitizeAuthLogMeta } from './authLogger';

test('mapFirebaseAuthError handles all 8 required Firebase Auth error codes clearly', () => {
  const host = 'goodscanimaging.vercel.app';

  const unauthorized = mapFirebaseAuthError({ code: 'auth/unauthorized-domain' }, { host, mode: 'google' });
  assert.equal(unauthorized.code, 'auth/unauthorized-domain');
  assert.match(unauthorized.message, /goodscanimaging\.vercel\.app/);
  assert.match(unauthorized.message, /Authorized domains/);

  const opNotAllowedGoogle = mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }, { host, mode: 'google' });
  assert.match(opNotAllowedGoogle.message, /Google Sign-In is currently disabled/);

  const opNotAllowedEmail = mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }, { host, mode: 'email' });
  assert.match(opNotAllowedEmail.message, /Email\/Password sign-in is currently disabled/);

  const popupBlocked = mapFirebaseAuthError({ code: 'auth/popup-blocked' }, { host, mode: 'google' });
  assert.equal(popupBlocked.shouldFallbackToRedirect, true);
  assert.match(popupBlocked.message, /blocked the Google sign-in popup/);

  const popupClosed = mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }, { host, mode: 'google' });
  assert.equal(popupClosed.shouldFallbackToRedirect, false);
  assert.match(popupClosed.message, /closed before completing/);

  const cancelledPopup = mapFirebaseAuthError({ code: 'auth/cancelled-popup-request' }, { host, mode: 'google' });
  assert.match(cancelledPopup.message, /already in progress/);

  const networkFailed = mapFirebaseAuthError({ code: 'auth/network-request-failed' }, { host, mode: 'google' });
  assert.match(networkFailed.message, /Network error/);

  const invalidApiKey = mapFirebaseAuthError({ code: 'auth/invalid-api-key' }, { host, mode: 'google' });
  assert.match(invalidApiKey.message, /VITE_FIREBASE_API_KEY/);

  const internalErr = mapFirebaseAuthError({ code: 'auth/internal-error' }, { host, mode: 'google' });
  assert.match(internalErr.message, /internal error/i);
});

test('shouldUseRedirectFallback only triggers in top-level windows when popup is blocked or unsupported', () => {
  assert.equal(shouldUseRedirectFallback('auth/popup-blocked', true), true);
  assert.equal(shouldUseRedirectFallback('auth/operation-not-supported-in-this-environment', true), true);
  assert.equal(shouldUseRedirectFallback('auth/popup-blocked', false), false);
  assert.equal(shouldUseRedirectFallback('auth/popup-closed-by-user', true), false);
  assert.equal(shouldUseRedirectFallback('auth/unauthorized-domain', true), false);
});

test('extractFirebaseErrorCode supports Firebase code and custom authCode', () => {
  assert.equal(extractFirebaseErrorCode({ code: 'auth/popup-blocked' }), 'auth/popup-blocked');
  assert.equal(extractFirebaseErrorCode({ authCode: 'auth/invalid-api-key' }), 'auth/invalid-api-key');
  assert.equal(extractFirebaseErrorCode(null), '');
  assert.equal(extractFirebaseErrorCode('raw'), '');
});

test('hasAdminCustomClaim and hasAdminRegistryRole enforce strict admin RBAC', () => {
  assert.equal(hasAdminCustomClaim({ admin: true }), true);
  assert.equal(hasAdminCustomClaim({ role: 'admin' }), true);
  assert.equal(hasAdminCustomClaim({ role: 'super_admin' }), true);
  assert.equal(hasAdminCustomClaim({ admin: false }), false);
  assert.equal(hasAdminCustomClaim({ role: 'patient' }), false);
  assert.equal(hasAdminCustomClaim({}), false);
  assert.equal(hasAdminCustomClaim(null), false);

  assert.equal(hasAdminRegistryRole('admin'), true);
  assert.equal(hasAdminRegistryRole('super_admin'), true);
  assert.equal(hasAdminRegistryRole('customer'), false);
  assert.equal(hasAdminRegistryRole(undefined), false);
});

test('sanitizeAuthLogMeta strips passwords, tokens, and patient PII while preserving safe diagnostics', () => {
  const safe = sanitizeAuthLogMeta({
    uid: 'uid-123',
    isAdmin: true,
    destination: '/admin/dashboard',
    password: 'super-secret-password',
    accessToken: 'ya29.secret-token',
    idToken: 'eyJhbGciOiJSUzI1NiJ9',
    phone: '+91 9876543210',
    patientName: 'Sensitive Name',
    email: 'private@example.com',
  });
  assert.deepEqual(safe, {
    uid: 'uid-123',
    isAdmin: true,
    destination: '/admin/dashboard',
  });
});
