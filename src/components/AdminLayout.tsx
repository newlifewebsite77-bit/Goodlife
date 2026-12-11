import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  Users,
  Stethoscope,
  Image as ImageIcon,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { FIREBASE_PROJECT_ID } from '../config/firebase';
import { logoutUser } from '../services/authService';
import { BrandLogo } from './BrandLogo';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/appointments', label: 'Appointments', icon: CalendarClock },
  { to: '/admin/services', label: 'Services & Prices', icon: Stethoscope },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/gallery', label: 'Gallery Media', icon: ImageIcon },
  { to: '/admin/reports', label: 'Reports & Export', icon: FileSpreadsheet },
  { to: '/admin/settings', label: 'Business Settings', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { user, isAdmin, authReady, firestoreOffline, settings } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentNav = ADMIN_NAV.find((item) => location.pathname.startsWith(item.to));

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center">
        <p className="text-sm text-[#718096]">Verifying administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#DCE6F2] rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-[#1677D2] mx-auto mb-3" />
          <h1 className="font-display font-bold text-xl text-[#102C54] mb-2">
            Admin Authentication Required
          </h1>
          <p className="text-sm text-[#718096] mb-6">
            Please sign in with an authorized administrator account to access the GOOD SCAN IMAGING management console.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/admin/login"
              className="px-4 py-2.5 bg-[#102C54] text-white text-sm font-semibold rounded-lg hover:bg-[#0A1D3A] transition-colors"
            >
              Go to Admin Login
            </Link>
            <Link
              to="/"
              className="px-4 py-2.5 bg-[#F4F8FC] text-[#102C54] text-sm font-medium rounded-lg hover:bg-[#E7EFF8] transition-colors"
            >
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#DCE6F2] rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
          <h1 className="font-display font-bold text-xl text-[#102C54] mb-2">
            Access Restricted
          </h1>
          <p className="text-sm text-[#4A5568] mb-2">
            Signed in as <span className="font-medium text-[#102C54]">{user.email}</span>.
          </p>
          <p className="text-sm text-[#718096] mb-6">
            This account does not have administrator permissions. Customer accounts cannot access administrative dashboards or clinic records.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/dashboard"
              className="px-4 py-2.5 bg-[#1677D2] text-white text-sm font-semibold rounded-lg hover:bg-[#115FA8] transition-colors"
            >
              Open Customer Dashboard
            </Link>
            <Link
              to="/"
              className="px-4 py-2.5 bg-[#F4F8FC] text-[#102C54] text-sm font-medium rounded-lg hover:bg-[#E7EFF8] transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logoutUser();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#102C54] text-white shrink-0">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <Link to="/admin/dashboard">
            <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} inverted />
          </Link>
        </div>
        <nav aria-label="Admin navigation" className="flex-1 px-3 py-5 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1677D2] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            View Public Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#102C54] text-white flex flex-col h-full shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} inverted />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin sidebar"
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-[#1677D2] text-white'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                Public Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Dismiss sidebar overlay"
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E2EAF4] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg text-[#102C54] hover:bg-[#F4F8FC]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#718096] truncate">
              <span>Admin</span>
              <span className="mx-2 text-[#CBD5E1]">/</span>
              <span className="font-semibold text-[#102C54]">
                {currentNav?.label || 'Dashboard'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#718096] truncate max-w-[220px]">
              {user.email}
            </span>
            <Link
              to="/admin/appointments"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
            >
              Manage Bookings
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {firestoreOffline && (
            <div
              role="alert"
              className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span>
                Firestore database <code className="font-mono font-semibold">(default)</code> was not found in Firebase project{' '}
                <code className="font-mono font-semibold">{FIREBASE_PROJECT_ID}</code>. Create the Firestore database and publish your security rules in Firebase Console to enable live bookings and admin saves.
              </span>
              <a
                href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-3.5 py-2 bg-[#102C54] text-white text-xs font-semibold rounded-lg hover:bg-[#0A1D3A] transition-colors text-center"
              >
                Open Firestore Console
              </a>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
};
