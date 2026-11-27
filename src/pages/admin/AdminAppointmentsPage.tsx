import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MessageCircle,
  CalendarPlus,
  Trash2,
  X,
  CheckCircle2,
  ExternalLink,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  deleteAppointmentByAdmin,
  subscribeAllAppointments,
  updateAppointmentByAdmin,
} from '../../services/appointmentService';
import { logAdminActivity } from '../../services/settingsService';
import { addAppointmentToGoogleCalendar } from '../../services/workspaceService';
import { filterAppointments, formatCreatedDate } from '../../utils/catalogLogic';
import { buildWhatsAppCustomerUpdateUrl, formatINR } from '../../utils/bookingLogic';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { Appointment, AppointmentStatus } from '../../types';

const STATUS_OPTIONS: (AppointmentStatus | 'All')[] = [
  'All',
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Cancellation Requested',
];

export const AdminAppointmentsPage: React.FC = () => {
  const { settings } = useApp();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'All'>('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Selected appointment modal state
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [editStatus, setEditStatus] = useState<AppointmentStatus>('Pending');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editBranch, setEditBranch] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirmation dialogs
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [calendarTarget, setCalendarTarget] = useState<Appointment | null>(null);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarLink, setCalendarLink] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAllAppointments(
      (rows) => {
        setAppointments(rows);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const serviceNames = useMemo(() => {
    const set = new Set(appointments.map((a) => a.serviceName));
    return Array.from(set).sort();
  }, [appointments]);

  const filtered = useMemo(
    () =>
      filterAppointments(appointments, {
        search,
        status: statusFilter,
        serviceName: serviceFilter,
        dateFrom,
        dateTo,
      }),
    [appointments, search, statusFilter, serviceFilter, dateFrom, dateTo]
  );

  const openManageModal = (appt: Appointment) => {
    setSelected(appt);
    setEditStatus(appt.status);
    setEditDate(appt.appointmentDate);
    setEditTime(appt.appointmentTime);
    setEditBranch(appt.branch || settings.branches[0] || '');
    setEditNotes(appt.adminNotes || '');
    setCalendarLink(null);
    setNotice(null);
    setError(null);
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await updateAppointmentByAdmin(selected.id, {
        status: editStatus,
        appointmentDate: editDate,
        appointmentTime: editTime,
        branch: editBranch,
        adminNotes: editNotes,
      });
      await logAdminActivity({
        action: `Updated Appointment (${editStatus})`,
        targetType: 'appointment',
        targetId: selected.bookingId,
        details: `${selected.customerName} — ${selected.serviceName} (${editDate} ${editTime})`,
      });
      setSelected({
        ...selected,
        status: editStatus,
        appointmentDate: editDate,
        appointmentTime: editTime,
        branch: editBranch,
        adminNotes: editNotes,
      });
      setNotice(`Saved changes for booking ${selected.bookingId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (appt: Appointment, nextStatus: AppointmentStatus) => {
    setError(null);
    try {
      await updateAppointmentByAdmin(appt.id, { status: nextStatus });
      await logAdminActivity({
        action: `Marked ${nextStatus}`,
        targetType: 'appointment',
        targetId: appt.bookingId,
        details: `${appt.customerName} (${appt.serviceName})`,
      });
      setNotice(`Booking ${appt.bookingId} updated to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      await deleteAppointmentByAdmin(deleteTarget.id);
      await logAdminActivity({
        action: 'Deleted Appointment',
        targetType: 'appointment',
        targetId: deleteTarget.bookingId,
        details: `Deleted booking for ${deleteTarget.customerName} (${deleteTarget.serviceName})`,
      });
      if (selected?.id === deleteTarget.id) setSelected(null);
      setNotice(`Booking ${deleteTarget.bookingId} was permanently deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCalendarSync = async () => {
    if (!calendarTarget) return;
    setCalendarLoading(true);
    setError(null);
    try {
      const result = await addAppointmentToGoogleCalendar(calendarTarget, settings);
      setCalendarLink(result.htmlLink);
      await logAdminActivity({
        action: 'Synced to Google Calendar',
        targetType: 'appointment',
        targetId: calendarTarget.bookingId,
        details: `Created calendar event for ${calendarTarget.customerName} on ${calendarTarget.appointmentDate}`,
      });
      setNotice(`Google Calendar event created for ${calendarTarget.bookingId}.`);
      setCalendarTarget(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sync with Google Calendar. Please verify popup permission.'
      );
      setCalendarTarget(null);
    } finally {
      setCalendarLoading(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setServiceFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102C54]">
          Appointment Management
        </h1>
        <p className="text-sm text-[#718096] mt-1">
          Confirm, reschedule, complete, cancel, add admin notes, send WhatsApp updates, or sync appointments to Google Calendar.
        </p>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
            {calendarLink && (
              <a
                href={calendarLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline font-semibold ml-2"
              >
                Open Event <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, phone, booking ID, or test..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | 'All')}
            className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by diagnostic test"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
          >
            <option value="All">All Tests</option>
            {serviceNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-lg transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Reset Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#718096]">
          <label className="inline-flex items-center gap-2">
            <span>From:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F4F8FC] border border-[#DCE6F2] rounded-md text-[#1B293B]"
            />
          </label>
          <label className="inline-flex items-center gap-2">
            <span>To:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1.5 bg-[#F4F8FC] border border-[#DCE6F2] rounded-md text-[#1B293B]"
            />
          </label>
          <span className="ml-auto tabular-nums">
            Showing <strong className="text-[#102C54]">{filtered.length}</strong> of {appointments.length} bookings
          </span>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-[#718096]">Loading appointments...</p>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#718096]">
            No appointments match your current filter criteria.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#E2EAF4] text-xs font-semibold text-[#718096] uppercase tracking-wider">
                  <th className="py-3 px-4">Booking ID</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Test &amp; Price</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9] text-sm">
                {filtered.map((appt) => (
                  <tr key={appt.id} className="hover:bg-[#F9FCFF] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#102C54] whitespace-nowrap">
                      {appt.bookingId}
                      <div className="font-sans text-[11px] font-normal text-[#718096] mt-0.5">
                        Created {formatCreatedDate(appt.createdAt)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#102C54]">{appt.customerName}</div>
                      <div className="text-xs text-[#718096] tabular-nums">{appt.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1B293B]">{appt.serviceName}</div>
                      <div className="text-xs text-[#718096] tabular-nums">
                        {appt.serviceCategory} · {formatINR(appt.priceAtBooking)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <div className="text-[#1B293B] font-medium">{appt.appointmentDate}</div>
                      <div className="text-xs text-[#718096]">{appt.appointmentTime}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={appt.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {appt.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleQuickStatus(appt, 'Confirmed')}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-md transition-colors"
                          >
                            Confirm
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openManageModal(appt)}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-md transition-colors"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(appt)}
                          aria-label={`Delete booking ${appt.bookingId}`}
                          className="p-1.5 text-[#718096] hover:text-red-600 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manage Appointment Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C54]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-booking-title"
        >
          <div className="bg-white border border-[#DCE6F2] rounded-xl max-w-2xl w-full p-6 shadow-xl my-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2EAF4]">
              <div>
                <p className="font-mono text-xs text-[#1677D2] font-semibold">{selected.bookingId}</p>
                <h2 id="manage-booking-title" className="font-display text-lg font-bold text-[#102C54]">
                  {selected.customerName} — {selected.serviceName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close appointment dialog"
                className="p-1 text-[#718096] hover:text-[#102C54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 text-sm border-b border-[#E2EAF4]">
              <div>
                <span className="text-xs text-[#718096] block">Phone</span>
                <span className="font-medium text-[#102C54] tabular-nums">{selected.phone}</span>
              </div>
              <div>
                <span className="text-xs text-[#718096] block">Email</span>
                <span className="font-medium text-[#102C54] break-all">{selected.email || '—'}</span>
              </div>
              <div>
                <span className="text-xs text-[#718096] block">Age / Gender</span>
                <span className="font-medium text-[#102C54]">
                  {selected.age || '—'} / {selected.gender || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#718096] block">Price at Booking (Indicative Demo)</span>
                <span className="font-semibold text-[#102C54] tabular-nums">
                  {formatINR(selected.priceAtBooking)}
                  {selected.homeCollection ? ' · Home Collection Requested' : ''}
                </span>
              </div>
              {selected.additionalMessage && (
                <div className="sm:col-span-2">
                  <span className="text-xs text-[#718096] block">Patient Notes</span>
                  <p className="text-sm text-[#4A5568] mt-0.5">{selected.additionalMessage}</p>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveChanges} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Booking Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AppointmentStatus)}
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Cancellation Requested">Cancellation Requested</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Branch
                  </label>
                  <select
                    value={editBranch}
                    onChange={(e) => setEditBranch(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    {editBranch && !(settings.branches || []).includes(editBranch) && (
                      <option value={editBranch}>{editBranch}</option>
                    )}
                    {(settings.branches || []).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Reschedule Date
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Reschedule Time Slot
                  </label>
                  <select
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    {editTime && !(settings.timeSlots || []).includes(editTime) && (
                      <option value={editTime}>{editTime}</option>
                    )}
                    {(settings.timeSlots || []).map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Admin Notes (Internal &amp; Scheduling Remarks)
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Preparation reminder sent, slot confirmed by front desk..."
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2EAF4]">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildWhatsAppCustomerUpdateUrl(
                      {
                        ...selected,
                        status: editStatus,
                        appointmentDate: editDate,
                        appointmentTime: editTime,
                      },
                      settings
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Patient
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setCalendarTarget({
                        ...selected,
                        status: editStatus,
                        appointmentDate: editDate,
                        appointmentTime: editTime,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg transition-colors"
                  >
                    <CalendarPlus className="w-4 h-4 text-[#1677D2]" />
                    Sync to Google Calendar
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 text-sm font-medium text-[#4A5568] hover:text-[#102C54]"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Booking Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Appointment Record?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete booking ${deleteTarget.bookingId} for ${deleteTarget.customerName}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Permanently"
        destructive
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Google Calendar Mutation Confirmation */}
      <ConfirmDialog
        open={Boolean(calendarTarget)}
        title="Add Appointment to Google Calendar?"
        description={
          calendarTarget
            ? `This will create an event on your signed-in Google Calendar for "${calendarTarget.serviceName}" (${calendarTarget.customerName}) on ${calendarTarget.appointmentDate} at ${calendarTarget.appointmentTime}. You may be prompted to authorize Google Calendar access.`
            : ''
        }
        confirmLabel="Create Calendar Event"
        loading={calendarLoading}
        onConfirm={handleConfirmCalendarSync}
        onCancel={() => setCalendarTarget(null)}
      />
    </div>
  );
};
