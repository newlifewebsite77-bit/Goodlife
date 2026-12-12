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
} from '../../services/authService';
import { isAuthorizedAdminEmail } from '../../utils/adminAuth';
import { logAuthEvent } from '../../utils/authLogger';
import { BrandLogo } from '../../components/BrandLogo';

const LEGACY_REMEMBER_ADMIN_EMAIL_KEY = 'gsi_remembered_admin_email';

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

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Ensure previously saved admin email is cleared and fields start blank on every visit
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_REMEMBER_ADMIN_EMAIL_KEY);
    } catch {
      // Ignore storage errors in private browsing modes
    }
    setEmail('');
    setPassword('');
  }, []);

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

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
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
        const signedInUser = await loginAdminWithEmail(email, password, true);
        const authorizedAdmin = await syncAuthenticatedUser(signedInUser);
        setEmail('');
        setPassword('');
        if (authorizedAdmin) {
          logAuthEvent('auth_redirect_destination', {
            uid: signedInUser.uid,
            isAdmin: true,
            destination: '/admin/dashboard',
            reason: 'email_login_success',
          });
          navigate('/admin/dashboard', { replace: true });
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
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
      setEmail('');
      setPassword('');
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
          Restricted to authorized {settings.businessName} administrators only. Sign in with your admin email &amp; password below.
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
            className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{activeError}</span>
          </div>
        )}

        {info && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={handleEmailSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#102C54] mb-1">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                name="admin_email"
                type="email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                  name="admin_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
            <div className="flex justify-end">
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
