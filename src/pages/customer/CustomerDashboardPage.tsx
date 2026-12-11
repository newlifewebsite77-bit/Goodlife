import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Eye,
  LogOut,
  MessageCircle,
  Save,
  UserCircle2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  requestAppointmentCancellation,
  subscribeUserAppointments,
} from '../../services/appointmentService';
import { updateUserProfile } from '../../services/userService';
import { logoutUser } from '../../services/authService';
import { addAppointmentToGoogleCalendar } from '../../services/workspaceService';
import type { Appointment, GenderOption } from '../../types';
import {
  buildWhatsAppBookingUrl,
  canCustomerRequestCancellation,
  formatINR,
} from '../../utils/bookingLogic';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export const CustomerDashboardPage: React.FC = () => {
  const { user, userProfile, authReady, settings, refreshUserProfile } = useApp();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [calendarTarget, setCalendarTarget] = useState<Appointment | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<GenderOption>('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (userProfile || user) {
      setFullName(userProfile?.fullName || user?.displayName || '');
      setPhone(userProfile?.phone || '');
      setAge(userProfile?.age || '');
      setGender(userProfile?.gender || '');
    }
  }, [userProfile, user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      setAppointments([]);
      setLoadingBookings(false);
      return;
    }
    setLoadingBookings(true);
    const unsub = subscribeUserAppointments(
      user.uid,
      (rows) => {
        setAppointments(rows);
        setLoadingBookings(false);
      },
      () => {
        setLoadingBookings(false);
      }
    );
    return () => unsub();
  }, [authReady, user]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const total = appointments.length;
    const upcoming = appointments.filter(
      (a) => a.appointmentDate >= todayIso && (a.status === 'Pending' || a.status === 'Confirmed')
    ).length;
    const pending = appointments.filter((a) => a.status === 'Pending').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    return { total, upcoming, pending, completed };
  }, [appointments, todayIso]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#718096]">
        Loading your patient portal...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-8">
          <UserCircle2 className="w-10 h-10 text-[#1677D2] mx-auto mb-3" />
          <h1 className="font-display font-bold text-xl text-[#102C54] mb-2">
            Sign In to View Your Bookings
          </h1>
          <p className="text-sm text-[#718096] mb-6">
            Access your personal appointment history, track confirmation updates, and manage your profile.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Sign In / Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setToast(null);
    try {
      await updateUserProfile(user.uid, { fullName, phone, age, gender });
      await refreshUserProfile();
      setToast('Profile updated successfully.');
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmCancellation = async () => {
    if (!cancelTarget) return;
    setActionLoading(true);
    try {
      await requestAppointmentCancellation(cancelTarget.id);
      setToast(`Cancellation request submitted for ${cancelTarget.bookingId}.`);
      setCancelTarget(null);
      if (selectedBooking?.id === cancelTarget.id) {
        setSelectedBooking({ ...selectedBooking, status: 'Cancellation Requested' });
      }
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : 'Unable to request cancellation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmCalendar = async () => {
    if (!calendarTarget) return;
    setActionLoading(true);
    try {
      const res = await addAppointmentToGoogleCalendar(calendarTarget, settings);
      setToast(`Event created on Google Calendar for ${calendarTarget.bookingId}.`);
      setCalendarTarget(null);
      if (res.htmlLink) {
        setToast(`Added to Google Calendar (${calendarTarget.bookingId}).`);
      }
    } catch (err: unknown) {
      setToast(err instanceof Error ? err.message : 'Unable to sync to Google Calendar.');
      setCalendarTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    navigate('/');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#1677D2] mb-1">Customer Dashboard</p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54]">
            Welcome, {fullName || user.email}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/book"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Calendar className="w-4 h-4" />
            Book New Test
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#DCE6F2] text-[#4A5568] hover:text-[#102C54] text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-4 bg-white border border-[#1677D2]/40 rounded-lg text-sm text-[#102C54] flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1677D2] shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#718096] hover:text-[#102C54]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Appointments', value: stats.total },
          { label: 'Upcoming Appointments', value: stats.upcoming },
          { label: 'Pending Confirmation', value: stats.pending },
          { label: 'Completed Visits', value: stats.completed },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#DCE6F2] rounded-xl p-5">
            <p className="text-xs text-[#718096] mb-1.5">{card.label}</p>
            <p className="font-mono font-bold text-2xl text-[#102C54] tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* My Bookings */}
        <section className="lg:col-span-8 bg-white border border-[#DCE6F2] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2EAF4] flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-[#102C54]">My Bookings</h2>
            <span className="text-xs text-[#718096] tabular-nums">
              {appointments.length} {appointments.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {loadingBookings ? (
            <div className="p-8 text-sm text-[#718096]">Loading your appointments...</div>
          ) : appointments.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display font-semibold text-base text-[#102C54] mb-1.5">
                No appointments booked yet
              </p>
              <p className="text-sm text-[#718096] mb-5">
                Your diagnostic bookings submitted while signed in appear here automatically.
              </p>
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1677D2] text-white text-sm font-semibold rounded-lg"
              >
                Book Your First Appointment
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F4F8FC] border-b border-[#E2EAF4] text-[11px] font-semibold text-[#718096]">
                    <th className="py-3 px-4">Booking ID</th>
                    <th className="py-3 px-4">Test Name</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF2FA] text-sm">
                  {appointments.map((appt) => (
                    <tr key={appt.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#102C54] tabular-nums whitespace-nowrap">
                        {appt.bookingId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#1B293B]">{appt.serviceName}</p>
                        <p className="text-xs text-[#718096] font-mono tabular-nums">
                          {formatINR(appt.priceAtBooking)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A5568] tabular-nums whitespace-nowrap">
                        <div>{appt.appointmentDate}</div>
                        <div className="text-[#718096]">{appt.appointmentTime}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={appt.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(appt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-md"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        {canCustomerRequestCancellation(appt.status) && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(appt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* My Profile */}
        <section className="lg:col-span-4 bg-white border border-[#DCE6F2] rounded-xl p-6">
          <h2 className="font-display font-bold text-base text-[#102C54] mb-4">My Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#102C54] mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#102C54] mb-1">
                Mobile Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-[#102C54] mb-1">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={user.email || ''}
                className="w-full px-3 py-2 text-sm bg-slate-100 border border-[#DCE6F2] rounded-lg text-[#718096] cursor-not-allowed"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-age" className="block text-xs font-semibold text-[#102C54] mb-1">
                  Age
                </label>
                <input
                  id="prof-age"
                  type="number"
                  min={0}
                  max={125}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-gender" className="block text-xs font-semibold text-[#102C54] mb-1">
                  Gender
                </label>
                <select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
                >
                  <option value="">—</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-[#102C54] hover:bg-[#0A1D3A] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 bg-[#102C54]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Booking details"
        >
          <div className="bg-white border border-[#DCE6F2] rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-[#E2EAF4]">
              <div>
                <p className="font-mono text-xs font-semibold text-[#1677D2]">
                  {selectedBooking.bookingId}
                </p>
                <h3 className="font-display font-bold text-lg text-[#102C54]">
                  {selectedBooking.serviceName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="p-1 text-[#718096] hover:text-[#102C54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm mb-6">
              <div>
                <dt className="text-xs text-[#718096]">Status</dt>
                <dd className="mt-1">
                  <StatusText status={selectedBooking.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Indicative Price at Booking</dt>
                <dd className="font-mono font-semibold text-[#102C54] tabular-nums mt-0.5">
                  {formatINR(selectedBooking.priceAtBooking)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Date &amp; Time</dt>
                <dd className="font-medium text-[#1B293B] tabular-nums">
                  {selectedBooking.appointmentDate} · {selectedBooking.appointmentTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Branch</dt>
                <dd className="font-medium text-[#1B293B]">{selectedBooking.branch}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Home Sample Collection</dt>
                <dd className="font-medium text-[#1B293B]">
                  {selectedBooking.homeCollection ? 'Requested' : 'Centre Visit'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Contact Phone</dt>
                <dd className="font-mono text-xs text-[#1B293B] tabular-nums">
                  {selectedBooking.phone}
                </dd>
              </div>
              {selectedBooking.additionalMessage && (
                <div className="col-span-2">
                  <dt className="text-xs text-[#718096]">Your Note</dt>
                  <dd className="text-xs text-[#4A5568] mt-0.5">
                    {selectedBooking.additionalMessage}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#E2EAF4]">
              <a
                href={buildWhatsAppBookingUrl(selectedBooking, settings)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Desk
              </a>
              <button
                type="button"
                onClick={() => setCalendarTarget(selectedBooking)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#1677D2]" />
                Add to Google Calendar
              </button>
              {canCustomerRequestCancellation(selectedBooking.status) && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(selectedBooking)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg ml-auto"
                >
                  Request Cancellation
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Submit Cancellation Request?"
        description={
          cancelTarget
            ? `Request cancellation for booking ${cancelTarget.bookingId} (${cancelTarget.serviceName} on ${cancelTarget.appointmentDate})? Our reception team will finalize the cancellation.`
            : ''
        }
        confirmLabel="Submit Cancellation Request"
        destructive
        loading={actionLoading}
        onConfirm={handleConfirmCancellation}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(calendarTarget)}
        title="Add Appointment to Google Calendar?"
        description={
          calendarTarget
            ? `Create a calendar event on your primary Google Calendar for ${calendarTarget.serviceName} on ${calendarTarget.appointmentDate} at ${calendarTarget.appointmentTime}?`
            : ''
        }
        confirmLabel="Add to Calendar"
        loading={actionLoading}
        onConfirm={handleConfirmCalendar}
        onCancel={() => setCalendarTarget(null)}
      />
    </div>
  );
};
