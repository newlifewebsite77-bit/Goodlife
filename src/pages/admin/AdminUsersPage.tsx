import React, { useEffect, useMemo, useState } from 'react';
import { Search, UserCircle2, Mail, Phone, CalendarClock } from 'lucide-react';
import { listAllUsers } from '../../services/userService';
import { subscribeAllAppointments } from '../../services/appointmentService';
import { formatCreatedDate } from '../../utils/catalogLogic';
import { formatINR } from '../../utils/bookingLogic';
import { StatusText } from '../../components/StatusText';
import type { Appointment, UserProfile } from '../../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  useEffect(() => {
    listAllUsers()
      .then((rows) => {
        setUsers(rows);
        if (rows.length > 0) setSelectedUid(rows[0].uid);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load registered users.');
        setLoading(false);
      });

    const unsub = subscribeAllAppointments((rows) => setAppointments(rows));
    return () => unsub();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const selectedUser = useMemo(
    () => users.find((u) => u.uid === selectedUid) || null,
    [users, selectedUid]
  );

  const selectedUserBookings = useMemo(() => {
    if (!selectedUser) return [];
    const emailLower = (selectedUser.email || '').toLowerCase();
    const cleanPhone = (selectedUser.phone || '').replace(/\D/g, '');
    return appointments.filter((appt) => {
      if (appt.userId && appt.userId === selectedUser.uid) return true;
      if (emailLower && (appt.email || '').toLowerCase() === emailLower) return true;
      if (cleanPhone && cleanPhone.length >= 7 && (appt.phone || '').replace(/\D/g, '') === cleanPhone) {
        return true;
      }
      return false;
    });
  }, [appointments, selectedUser]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102C54]">
          Registered Customers
        </h1>
        <p className="text-sm text-[#718096] mt-1">
          Inspect patient portal accounts and view matched diagnostic booking histories.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer Directory */}
        <section className="lg:col-span-5 bg-white border border-[#E2EAF4] rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#E2EAF4]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name, email, or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
              />
            </div>
          </div>

          {loading ? (
            <p className="p-8 text-center text-sm text-[#718096]">Loading registered customers...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#718096]">
              No registered customers found.
            </p>
          ) : (
            <ul className="divide-y divide-[#EEF3F9] max-h-[600px] overflow-y-auto">
              {filteredUsers.map((u) => {
                const isSelected = u.uid === selectedUid;
                return (
                  <li key={u.uid}>
                    <button
                      type="button"
                      onClick={() => setSelectedUid(u.uid)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                        isSelected ? 'bg-[#EEF5FD]' : 'hover:bg-[#F9FCFF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#102C54] truncate">
                          {u.fullName}
                        </p>
                        <p className="text-xs text-[#718096] truncate">{u.email}</p>
                        {u.phone && (
                          <p className="text-xs text-[#4A5568] tabular-nums mt-0.5">{u.phone}</p>
                        )}
                      </div>
                      <span className="text-xs text-[#718096] shrink-0 tabular-nums">
                        Joined {formatCreatedDate(u.createdAt)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Customer Detail + Booking History */}
        <section className="lg:col-span-7 bg-white border border-[#E2EAF4] rounded-xl p-6">
          {!selectedUser ? (
            <div className="py-16 text-center text-sm text-[#718096]">
              Select a registered customer from the directory to inspect their details and appointments.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E2EAF4]">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#EEF5FD] text-[#1677D2] flex items-center justify-center shrink-0">
                    <UserCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#102C54]">
                      {selectedUser.fullName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#718096] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" />
                        {selectedUser.email}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="w-3.5 h-3.5" />
                        {selectedUser.phone || 'Not provided'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs text-[#718096]">
                  <div>Age: {selectedUser.age || '—'}</div>
                  <div>Gender: {selectedUser.gender || '—'}</div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-bold text-[#102C54] inline-flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-[#1677D2]" />
                    Booking History ({selectedUserBookings.length})
                  </h3>
                </div>

                {selectedUserBookings.length === 0 ? (
                  <p className="text-sm text-[#718096] py-8 text-center bg-[#F8FBFF] rounded-lg border border-[#E2EAF4]">
                    No appointments linked to this customer yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedUserBookings.map((appt) => (
                      <div
                        key={appt.id}
                        className="p-4 rounded-lg border border-[#E2EAF4] bg-[#FBFDFF] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold text-[#1677D2]">
                              {appt.bookingId}
                            </span>
                            <StatusText status={appt.status} />
                          </div>
                          <p className="text-sm font-semibold text-[#102C54] mt-1">
                            {appt.serviceName}
                          </p>
                          <p className="text-xs text-[#718096] mt-0.5 tabular-nums">
                            {appt.appointmentDate} · {appt.appointmentTime} · {appt.branch}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <div className="text-sm font-bold text-[#102C54] tabular-nums">
                            {formatINR(appt.priceAtBooking)}
                          </div>
                          <div className="text-xs text-[#718096]">{appt.serviceCategory}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
