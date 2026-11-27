import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { loginWithEmail, signInWithGoogle } from '../../services/authService';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { BrandLogo } from '../../components/BrandLogo';

export const AdminLoginPage: React.FC = () => {
  const { user, isAdmin, authReady, settings } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authReady, user, isAdmin, navigate]);

  const handleGoogleAdminSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await loginWithEmail(email, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#102C54] flex flex-col items-center justify-center p-4">
      <div className="mb-8">
        <Link to="/">
          <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} inverted />
        </Link>
      </div>

      <div className="max-w-md w-full bg-white rounded-xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 text-[#102C54] mb-2">
          <ShieldCheck className="w-5 h-5 text-[#1677D2]" />
          <h1 className="font-display font-bold text-xl">Administrator Console Login</h1>
        </div>
        <p className="text-xs text-[#718096] leading-relaxed mb-6">
          Restricted to authorized {settings.businessName} administrators. Standard customer accounts cannot access this panel.
        </p>

        {user && !isAdmin && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900"
          >
            Currently signed in as <strong>{user.email}</strong>, which does not have administrator privileges. Sign in with an authorized administrator account or return to the{' '}
            <Link to="/dashboard" className="underline font-semibold">
              Customer Portal
            </Link>
            .
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-5">
          <GoogleSignInButton
            onClick={handleGoogleAdminSignIn}
            disabled={loading}
            label="Sign in with Admin Google Account"
          />
        </div>

        <div className="relative flex items-center my-5">
          <div className="flex-1 border-t border-[#E2EAF4]" />
          <span className="px-3 text-[11px] text-[#718096]">or admin email login</span>
          <div className="flex-1 border-t border-[#E2EAF4]" />
        </div>

        <form onSubmit={handleEmailSignIn} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#102C54] mb-1">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-[#102C54] mb-1">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#102C54] hover:bg-[#0A1D3A] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to Admin Console'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#EBF2FA] text-center">
          <Link to="/" className="text-xs font-medium text-[#4A5568] hover:text-[#102C54]">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
};
