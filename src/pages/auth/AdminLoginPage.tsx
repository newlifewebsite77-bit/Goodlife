import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  loginAdminWithEmail,
  logoutUser,
  requestAdminPasswordReset,
  resendVerificationEmail,
  signInAdminWithGoogle,
  verifyWithGoogleAndSetAdminPassword,
} from '../../services/authService';
import { isAuthorizedAdminEmail } from '../../utils/adminAuth';
import { logAuthEvent } from '../../utils/authLogger';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { BrandLogo } from '../../components/BrandLogo';

const REMEMBER_ADMIN_EMAIL_KEY = 'gsi_remembered_admin_email';

function loadRememberedAdminEmail(): string {
  try {
    return window.localStorage.getItem(REMEMBER_ADMIN_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

export const AdminLoginPage: React.FC = () => {
  const {
    user,
    isAdmin,
    authReady,
    authError,
    clearAuthError,
    firebaseConfigured,
    settings,
    refreshAuthSession,
    syncAuthenticatedUser,
  } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState<string>(() => loadRememberedAdminEmail());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [canLinkPasswordViaGoogle, setCanLinkPasswordViaGoogle] = useState(false);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      logAuthEvent('auth_redirect_destination', {
        uid: user.uid,
        isAdmin: true,
        destination: '/admin/dashboard',
        reason: 'auth_state_effect',
      });
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authReady, user, isAdmin, navigate]);

  const persistRememberedEmail = (emailValue: string, shouldRemember: boolean) => {
    try {
      if (shouldRemember && emailValue.trim()) {
        window.localStorage.setItem(REMEMBER_ADMIN_EMAIL_KEY, emailValue.trim());
      } else {
        window.localStorage.removeItem(REMEMBER_ADMIN_EMAIL_KEY);
      }
    } catch {
      // Ignore storage errors in private browsing modes
    }
  };

  const handleGoogleAdminSignIn = async () => {
    if (loading) return;
    logAuthEvent('google_button_clicked', {
      page: '/admin/login',
      mode: 'admin',
    });
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
    setCanLinkPasswordViaGoogle(false);
    let redirected = false;
    try {
      const signedInUser = await signInAdminWithGoogle(rememberMe);
      if (!signedInUser) {
        redirected = true;
        return;
      }
      const authorizedAdmin = await syncAuthenticatedUser(signedInUser, true);
      if (authorizedAdmin) {
        logAuthEvent('auth_redirect_destination', {
          uid: signedInUser.uid,
          isAdmin: true,
          destination: '/admin/dashboard',
          reason: 'google_popup_success',
        });
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      if (!redirected) {
        setLoading(false);
      }
    }
  };

  const handleVerifyGoogleAndLinkPassword = async () => {
    if (password.length < 6) {
      setError('Password must be at least 6 characters to link with Firebase Authentication.');
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
    try {
      persistRememberedEmail(email, rememberMe);
      const result = await verifyWithGoogleAndSetAdminPassword(password, rememberMe);
      if (result.redirected) return;
      setCanLinkPasswordViaGoogle(false);
      await refreshAuthSession();
      setInfo(
        result.action === 'linked'
          ? 'Email & password sign-in is now activated on your verified admin account. Redirecting to Admin Console...'
          : 'Your admin password has been updated in Firebase Authentication. Redirecting to Admin Console...'
      );
      navigate('/admin/dashboard', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to link password with Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
    setCanLinkPasswordViaGoogle(false);
    try {
      if (resetMode) {
        if (!email.trim()) {
          throw new Error('Please enter your administrator email address.');
        }
        await requestAdminPasswordReset(email);
        setInfo(
          'Password reset instructions have been sent if an email/password account exists for that address.'
        );
      } else {
        persistRememberedEmail(email, rememberMe);
        await loginAdminWithEmail(email, password, rememberMe);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Admin sign-in failed.';
      const code = (err as { authCode?: string; code?: string })?.authCode ?? (err as { code?: string })?.code ?? '';
      setError(message);
      if (
        !resetMode &&
        isAuthorizedAdminEmail(email) &&
        password.length >= 6 &&
        (code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found' ||
          message.includes('Invalid email or password'))
      ) {
        setCanLinkPasswordViaGoogle(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
    try {
      await logoutUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      await resendVerificationEmail();
      setInfo('Verification email sent. Open the link in your inbox, then click "I\'ve Verified — Continue".');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const verifiedAdmin = await refreshAuthSession();
      if (verifiedAdmin) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        setError('Your email is still pending verification. Please click the verification link sent to your inbox, then try again.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to refresh verification status.');
    } finally {
      setLoading(false);
    }
  };

  const isUnverifiedBootstrappedAdmin = Boolean(
    user && !isAdmin && !user.emailVerified && isAuthorizedAdminEmail(user.email)
  );
  const activeError = error || authError;

  return (
    <div className="min-h-screen bg-[#102C54] flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Link to="/">
          <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} inverted />
        </Link>
      </div>

      <div className="max-w-md w-full bg-white rounded-xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 text-[#102C54] mb-1.5">
          <ShieldCheck className="w-5 h-5 text-[#1677D2] shrink-0" />
          <h1 className="font-display font-bold text-xl">Admin Login</h1>
        </div>
        <p className="text-xs text-[#718096] leading-relaxed mb-6">
          Restricted to authorized {settings.businessName} administrators only. Sign in directly with Google or use your admin email &amp; password below.
        </p>

        {!authReady && (
          <div className="py-10 text-center text-xs text-[#718096]">
            Checking administrator session...
          </div>
        )}

        {authReady && (
          <>

        {!firebaseConfigured && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed"
          >
            Firebase Web API key secret is not connected yet. Save your Firebase Web API key under <strong>Settings → Secrets</strong> (and Vercel Environment Variables) as <code className="font-mono font-semibold">FIREBASE_API_KEY</code> or <code className="font-mono font-semibold">VITE_FIREBASE_API_KEY</code>, then reload.
          </div>
        )}

        {isUnverifiedBootstrappedAdmin && user && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2.5"
          >
            <p>
              Signed in as <strong>{user.email}</strong>, but your email address is not verified yet. Click <strong>Resend Verification Email</strong>, open the link in your inbox, then click <strong>I&apos;ve Verified — Continue</strong>.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={loading}
                className="px-3 py-1.5 bg-[#1677D2] text-white font-semibold rounded-md hover:bg-[#115FA8] disabled:opacity-60"
              >
                I&apos;ve Verified — Continue
              </button>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={loading}
                className="px-3 py-1.5 bg-[#102C54] text-white font-semibold rounded-md hover:bg-[#0A1D3A] disabled:opacity-60"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                onClick={handleSwitchAccount}
                disabled={loading}
                className="px-3 py-1.5 bg-white border border-amber-300 text-amber-950 font-semibold rounded-md hover:bg-amber-100 disabled:opacity-60"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        {user && !isAdmin && !isUnverifiedBootstrappedAdmin && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2.5"
          >
            <p>
              Currently signed in as <strong>{user.email}</strong>, which does not have administrator privileges. Admin Console is restricted to administrators only.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSwitchAccount}
                disabled={loading}
                className="px-3 py-1.5 bg-[#102C54] text-white font-semibold rounded-md hover:bg-[#0A1D3A] disabled:opacity-60"
              >
                Sign Out &amp; Switch Account
              </button>
              <Link to="/dashboard" className="underline font-semibold text-amber-950">
                Customer Portal
              </Link>
            </div>
          </div>
        )}

        {activeError && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-3"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
            {canLinkPasswordViaGoogle && (
              <div className="pt-2 border-t border-red-200/80 space-y-2">
                <p className="text-[11px] text-red-900 leading-relaxed">
                  First time using this password? Verify once with Google as{' '}
                  <strong>{email.trim()}</strong> to save this exact password in Firebase Authentication for future email &amp; password logins.
                </p>
                <button
                  type="button"
                  onClick={handleVerifyGoogleAndLinkPassword}
                  disabled={loading}
                  className="w-full py-2 px-3 bg-[#1677D2] hover:bg-[#115FA8] text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-60"
                >
                  {loading ? 'Verifying with Google...' : 'Verify with Google & Activate This Password'}
                </button>
              </div>
            )}
          </div>
        )}

        {info && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        {!resetMode && (
          <>
            <div className="mb-5">
              <GoogleSignInButton
                onClick={handleGoogleAdminSignIn}
                disabled={loading}
                loading={loading}
                label={loading ? 'Signing in with Google...' : 'Sign in with Google'}
              />
              <p className="text-[11px] text-[#718096] text-center mt-2">
                Direct verified admin login via Google
              </p>
            </div>

            <div className="relative flex items-center my-5">
              <div className="flex-1 border-t border-[#E2EAF4]" />
              <span className="px-3 text-[11px] text-[#718096]">or sign in with email &amp; password</span>
              <div className="flex-1 border-t border-[#E2EAF4]" />
            </div>
          </>
        )}

        <form onSubmit={handleEmailSubmit} autoComplete="on" className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#102C54] mb-1">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setCanLinkPasswordViaGoogle(false);
                }}
                placeholder="admin@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
          </div>

          {!resetMode && (
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#102C54] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setCanLinkPasswordViaGoogle(false);
                  }}
                  placeholder="Enter admin password"
                  className="w-full pl-9 pr-11 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#718096] hover:text-[#102C54] rounded-md focus-visible:outline-2 focus-visible:outline-[#1677D2]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {!resetMode && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-remember"
                  className="inline-flex items-center gap-2 text-xs text-[#4A5568] cursor-pointer select-none"
                >
                  <input
                    id="admin-remember"
                    name="remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setRememberMe(next);
                      if (!next) {
                        persistRememberedEmail('', false);
                      }
                    }}
                    className="w-4 h-4 rounded border-[#CBD5E1] text-[#1677D2] focus:ring-[#1677D2]"
                  />
                  <span>Remember me on this device</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(true);
                    setShowPassword(false);
                    setError(null);
                    setInfo(null);
                    clearAuthError();
                  }}
                  className="text-xs font-medium text-[#1677D2] hover:underline"
                >
                  Forgot / Set password?
                </button>
              </div>
              <p className="text-[11px] text-[#718096]">
                {rememberMe
                  ? 'Keeps your admin session signed in on this device and lets your browser securely save your password.'
                  : 'Session will end when you close this browser tab.'}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#102C54] hover:bg-[#0A1D3A] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : resetMode
              ? 'Send Password Reset Link'
              : 'Sign In to Admin Console'}
          </button>

          {resetMode && (
            <button
              type="button"
              onClick={() => {
                setResetMode(false);
                setError(null);
                setInfo(null);
                clearAuthError();
              }}
              className="w-full py-2 text-xs font-medium text-[#4A5568] hover:text-[#102C54]"
            >
              ← Back to Admin Login
            </button>
          )}
        </form>
          </>
        )}

        <div className="mt-6 pt-4 border-t border-[#EBF2FA] text-center">
          <Link to="/" className="text-xs font-medium text-[#4A5568] hover:text-[#102C54]">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
};
