import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Mail, Lock, User, Phone } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
  signInWithGoogle,
} from '../../services/authService';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { logAuthEvent } from '../../utils/authLogger';

type AuthMode = 'login' | 'register' | 'reset';

export const LoginRegisterPage: React.FC = () => {
  const {
    user,
    isAdmin,
    authReady,
    authError,
    clearAuthError,
    settings,
    syncAuthenticatedUser,
  } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && user) {
      const destination = isAdmin ? '/admin/dashboard' : '/dashboard';
      logAuthEvent('auth_redirect_destination', {
        uid: user.uid,
        isAdmin,
        destination,
        reason: 'auth_state_effect',
      });
      navigate(destination, { replace: true });
    }
  }, [authReady, user, isAdmin, navigate]);

  const handleGoogle = async () => {
    if (loading) return;
    logAuthEvent('google_button_clicked', {
      page: '/login',
      mode,
    });
    setLoading(true);
    setError(null);
    setInfo(null);
    clearAuthError();
    let redirected = false;
    try {
      const signedInUser = await signInWithGoogle(rememberMe);
      if (!signedInUser) {
        redirected = true;
        return;
      }
      const authorizedAdmin = await syncAuthenticatedUser(signedInUser);
      const destination = authorizedAdmin ? '/admin/dashboard' : '/dashboard';
      logAuthEvent('auth_redirect_destination', {
        uid: signedInUser.uid,
        isAdmin: authorizedAdmin,
        destination,
        reason: 'google_popup_success',
      });
      navigate(destination, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      if (!redirected) {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setInfo(null);
    clearAuthError();
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password, rememberMe);
      } else if (mode === 'register') {
        if (fullName.trim().length < 2) {
          throw new Error('Please enter your full name (at least 2 characters).');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await registerWithEmail(fullName, phone, email, password);
      } else {
        if (!email.trim()) throw new Error('Please enter your registered email address.');
        await requestPasswordReset(email);
        setInfo('Password reset link sent if an account exists for that email.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const activeError = error || authError;

  return (
    <div className="max-w-md mx-auto px-4 py-14 lg:py-20">
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-semibold text-[#1677D2] mb-1.5">
            {settings.businessName} · Patient Portal
          </p>
          <h1 className="font-display font-bold text-2xl text-[#102C54]">
            {mode === 'login' && 'Sign in to Your Account'}
            {mode === 'register' && 'Create a Patient Account'}
            {mode === 'reset' && 'Reset Your Password'}
          </h1>
          <p className="text-xs text-[#718096] mt-1">
            View booking history, track appointment status, and manage your profile.
          </p>
        </div>

        {!authReady && (
          <div className="py-10 text-center text-xs text-[#718096]">
            Checking your sign-in session...
          </div>
        )}

        {authReady && (
          <>
        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setInfo(null);
              clearAuthError();
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login' ? 'bg-white text-[#102C54] shadow-sm' : 'text-[#4A5568]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setInfo(null);
              clearAuthError();
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register' ? 'bg-white text-[#102C54] shadow-sm' : 'text-[#4A5568]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              setError(null);
              setInfo(null);
              clearAuthError();
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'reset' ? 'bg-white text-[#102C54] shadow-sm' : 'text-[#4A5568]'
            }`}
          >
            Reset
          </button>
        </div>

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

        {/* Recommended Google Sign-In */}
        <div className="mb-5">
          <GoogleSignInButton
            onClick={handleGoogle}
            disabled={loading}
            loading={loading}
            label={
              loading
                ? 'Signing in with Google...'
                : mode === 'register'
                ? 'Continue with Google'
                : 'Sign in with Google'
            }
          />
          <p className="text-[11px] text-[#718096] text-center mt-2">
            Recommended · Instant verified sign-in via Firebase Authentication
          </p>
        </div>

        <div className="relative flex items-center my-5">
          <div className="flex-1 border-t border-[#E2EAF4]" />
          <span className="px-3 text-[11px] text-[#718096]">or use email &amp; password</span>
          <div className="flex-1 border-t border-[#E2EAF4]" />
        </div>

        <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#102C54] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#102C54] mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-phone"
                    name="tel"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#102C54] mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#102C54] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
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

          {mode === 'login' && (
            <label
              htmlFor="auth-remember"
              className="inline-flex items-center gap-2 text-xs text-[#4A5568] cursor-pointer select-none"
            >
              <input
                id="auth-remember"
                name="remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD5E1] text-[#1677D2] focus:ring-[#1677D2]"
              />
              <span>Remember me on this device</span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#102C54] hover:bg-[#0A1D3A] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In with Email'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Password Reset Email'}
          </button>
        </form>
          </>
        )}

        <div className="mt-6 pt-5 border-t border-[#EBF2FA] flex items-center justify-between text-xs text-[#718096]">
          <Link to="/book" className="hover:text-[#102C54]">
            Continue as guest booking
          </Link>
          <Link to="/admin/login" className="font-medium text-[#1677D2] hover:underline">
            Admin Login →
          </Link>
        </div>
      </div>
    </div>
  );
};
