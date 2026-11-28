import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, Phone, Mail, Clock, MapPin, X, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from './BrandLogo';
import { SERVICE_CATEGORIES } from '../config/businessConfig';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export const PublicLayout: React.FC = () => {
  const { settings, user, isAdmin } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FC] text-[#1B293B]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E2EAF4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 rounded-md shrink-0"
          >
            <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} />
          </Link>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A5568]"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#102C54] border-[#1677D2] font-semibold'
                      : 'border-transparent hover:text-[#102C54] hover:border-[#DCE6F2]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Admin Login link + single Primary CTA */}
          <div className="hidden lg:flex items-center gap-5 shrink-0">
            <Link
              to={user ? (isAdmin ? '/admin/dashboard' : '/dashboard') : '/admin/login'}
              className="text-sm font-medium text-[#4A5568] hover:text-[#102C54] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? (isAdmin ? 'Admin Console' : 'My Portal') : 'Admin Login'}
            </Link>
            <Link
              to="/book"
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Book Appointment
            </Link>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#102C54] hover:bg-[#F4F8FC] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#E2EAF4] px-4 pt-3 pb-5 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F4F8FC] text-[#102C54] font-semibold'
                      : 'text-[#4A5568] hover:bg-[#F4F8FC] hover:text-[#102C54]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-[#E2EAF4] flex flex-col gap-2.5">
              {user ? (
                <>
                  {isAdmin ? (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#102C54] bg-[#F4F8FC] rounded-lg"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#1677D2]" />
                      Admin Console
                    </Link>
                  ) : (
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#102C54] bg-[#F4F8FC] rounded-lg"
                    >
                      <UserCircle2 className="w-4 h-4" />
                      Customer Dashboard
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  to="/admin/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#102C54] bg-[#F4F8FC] rounded-lg"
                >
                  <ShieldCheck className="w-4 h-4 text-[#1677D2]" />
                  Admin Login
                </Link>
              )}
              <Link
                to="/book"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center justify-center px-4 py-3 text-sm font-semibold text-white bg-[#1677D2] rounded-lg"
              >
                Book Appointment
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1" key={location.pathname}>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#102C54] text-white border-t border-[#1D3E6E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
            <div className="space-y-4">
              <BrandLogo businessName={settings.businessName} logoUrl={settings.logoUrl} inverted />
              <p className="text-sm text-slate-300 leading-relaxed">
                {settings.tagline}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Demonstration diagnostic imaging centre platform with editable business details, services, and live appointment workflows.
              </p>
            </div>

            <div>
              <h3 className="font-display font-semibold text-sm text-white mb-4">Navigation</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
                <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
                <li><Link to="/services" className="hover:text-white transition-colors">Services &amp; Tests</Link></li>
                <li><Link to="/gallery" className="hover:text-white transition-colors">Clinic Gallery</Link></li>
                <li><Link to="/book" className="hover:text-white transition-colors">Book Appointment</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                <li><Link to="/dashboard" className="hover:text-white transition-colors">Customer Portal</Link></li>
                <li><Link to="/admin/login" className="hover:text-white transition-colors">Admin Login</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display font-semibold text-sm text-white mb-4">Diagnostic Departments</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                {SERVICE_CATEGORIES.map((cat) => (
                  <li key={cat.name}>
                    <Link
                      to={`/services?category=${encodeURIComponent(cat.name)}`}
                      className="hover:text-white transition-colors"
                    >
                      {cat.shortLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display font-semibold text-sm text-white mb-4">Contact Details (Demo)</h3>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#20B8CF] shrink-0 mt-0.5" />
                  <span>{settings.phone}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#20B8CF] shrink-0 mt-0.5" />
                  <span className="break-all">{settings.email}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#20B8CF] shrink-0 mt-0.5" />
                  <span>{settings.openingHours}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#20B8CF] shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <p>
              © {new Date().getFullYear()} {settings.businessName}. Demo Healthcare Website &amp; Booking Solution by SPEED GROWTH.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-white transition-colors">
                Terms &amp; Conditions
              </Link>
              {settings.socialLinks.linkedin && (
                <a
                  href={settings.socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
              )}
              {settings.socialLinks.instagram && (
                <a
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
