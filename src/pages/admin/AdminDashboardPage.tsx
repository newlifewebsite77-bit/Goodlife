import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Users,
  XCircle,
  CalendarCheck,
  Database,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { subscribeAllAppointments } from '../../services/appointmentService';
import { listAllUsers } from '../../services/userService';
import { listActivityLogs, logAdminActivity } from '../../services/settingsService';
import {
  computeAppointmentTrends,
  computeDashboardStats,
  formatCreatedDate,
} from '../../utils/catalogLogic';
import { formatINR } from '../../utils/bookingLogic';
import { StatusText } from '../../components/StatusText';
import type { ActivityLog, Appointment } from '../../types';

export const AdminDashboardPage: React.FC = () => {
  const {
    servicesFromFirestore,
    galleryFromFirestore,
    settingsFromFirestore,
    initializeDemoDataInFirestore,
  } = useApp();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

    Promise.all([
      listAllUsers().catch(() => []),
      listActivityLogs(12).catch(() => []),
    ]).then(([usersList, recentLogs]) => {
      setCustomerCount(usersList.length);
      setLogs(recentLogs);
    });

    return () => unsub();
  }, []);

  const stats = useMemo(
    () => computeDashboardStats(appointments, customerCount),
    [appointments, customerCount]
  );

  const trends = useMemo(() => computeAppointmentTrends(appointments, 7), [appointments]);

  const actionableBookings = useMemo(
    () =>
      appointments
        .filter((a) => a.status === 'Pending' || a.status === 'Cancellation Requested')
        .slice(0, 6),
    [appointments]
  );

  const needsSeed = !servicesFromFirestore || !galleryFromFirestore || !settingsFromFirestore;

  const handleSeedFirestore = async () => {
    setSeeding(true);
    setSeedMessage(null);
    setError(null);
    try {
      await initializeDemoDataInFirestore();
      await logAdminActivity({
        action: 'Initialized Demo Catalogue & Settings',
        targetType: 'settings',
        targetId: 'main',
        details: 'Seeded default 30 diagnostic tests, gallery items, and business settings into Firestore.',
      });
      setSeedMessage('Demo catalogue (30 tests), gallery media, and settings have been written to Firestore.');
      const updatedLogs = await listActivityLogs(12).catch(() => []);
      setLogs(updatedLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seed Firestore data.');
    } finally {
      setSeeding(false);
    }
  };

  const kpiCards = [
    {
      label: 'Total Bookings',
      value: stats.totalBookings,
      icon: CalendarClock,
      accent: 'text-[#102C54]',
    },
    {
      label: "Today's Bookings",
      value: stats.todaysBookings,
      icon: Clock,
      accent: 'text-[#1677D2]',
    },
    {
      label: 'Pending Confirmation',
      value: stats.pendingCount + stats.cancellationRequestedCount,
      icon: Clock,
      accent: 'text-amber-700',
    },
    {
      label: 'Confirmed',
      value: stats.confirmedCount,
      icon: CalendarCheck,
      accent: 'text-[#1677D2]',
    },
    {
      label: 'Completed',
      value: stats.completedCount,
      icon: CheckCircle2,
      accent: 'text-emerald-700',
    },
    {
      label: 'Cancelled',
      value: stats.cancelledCount,
      icon: XCircle,
      accent: 'text-red-700',
    },
    {
      label: 'Registered Customers',
      value: stats.totalCustomers,
      icon: Users,
      accent: 'text-[#102C54]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102C54]">
            Diagnostic Operations Overview
          </h1>
          <p className="text-sm text-[#718096] mt-1">
            Real-time appointment metrics, booking trends, and clinic configuration status.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/admin/reports"
            className="px-4 py-2 text-sm font-medium text-[#102C54] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors whitespace-nowrap"
          >
            Export Reports
          </Link>
          <Link
            to="/admin/appointments"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
          >
            Manage Appointments
          </Link>
        </div>
      </div>

      {needsSeed && (
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#102C54]">
                Firestore Demo Collections Ready to Initialize
              </h2>
              <p className="text-xs text-[#718096] mt-1">
                Currently displaying built-in demo defaults for{' '}
                {[
                  !servicesFromFirestore && 'diagnostic services (30 tests)',
                  !galleryFromFirestore && 'clinic gallery',
                  !settingsFromFirestore && 'business settings',
                ]
                  .filter(Boolean)
                  .join(', ')}
                . Seed them once to Firestore so your admin edits persist live.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedFirestore}
            disabled={seeding}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-[#102C54] hover:bg-[#0A1D3A] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {seeding ? 'Seeding Firestore...' : 'Initialize Demo Data in Firestore'}
          </button>
        </div>
      )}

      {seedMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
          {seedMessage}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* 7 KPI Metric Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-[#E2EAF4] rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-[#718096] leading-tight">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <div className={`font-display text-2xl font-bold tabular-nums ${card.accent}`}>
                {loading ? '—' : card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Trend Chart + Actionable Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 min-w-0 bg-white border border-[#E2EAF4] rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-[#102C54]">
                7-Day Appointment Volume
              </h2>
              <p className="text-xs text-[#718096] mt-0.5">
                Scheduled bookings versus completed diagnostic appointments
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#718096]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1677D2]" />
                Bookings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#20B8CF]" />
                Completed
              </span>
            </div>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="bookingsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1677D2" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1677D2" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20B8CF" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#20B8CF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2EAF4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#718096' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#718096' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DCE6F2',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  name="Bookings"
                  stroke="#1677D2"
                  strokeWidth={2}
                  fill="url(#bookingsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#20B8CF"
                  strokeWidth={2}
                  fill="url(#completedFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E2EAF4] rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#102C54]">
                Needs Front-Desk Action
              </h2>
              <p className="text-xs text-[#718096] mt-0.5">
                Pending bookings and customer cancellation requests
              </p>
            </div>
            <Link
              to="/admin/appointments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677D2] hover:underline"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {actionableBookings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
              <p className="text-sm font-medium text-[#102C54]">All caught up</p>
              <p className="text-xs text-[#718096] mt-1">
                No pending appointment requests require immediate action.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2EAF4] flex-1">
              {actionableBookings.map((appt) => (
                <li key={appt.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#102C54] truncate">
                      {appt.customerName}
                    </p>
                    <p className="text-xs text-[#718096] truncate">
                      {appt.serviceName} · {appt.appointmentDate} · {appt.appointmentTime}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusText status={appt.status} />
                    <p className="text-xs text-[#718096] tabular-nums mt-0.5">
                      {formatINR(appt.priceAtBooking)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Admin Activity Log */}
      <section className="bg-white border border-[#E2EAF4] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-[#1677D2]" />
          <h2 className="font-display text-base font-bold text-[#102C54]">
            Recent Administrator Activity
          </h2>
        </div>

        {logs.length === 0 ? (
          <p className="text-sm text-[#718096] py-4">
            No administrative changes have been logged yet. Actions on appointments, services, gallery items, and settings appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2EAF4] text-xs font-semibold text-[#718096] uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Module</th>
                  <th className="py-2.5 pr-4">Details</th>
                  <th className="py-2.5">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9] text-sm">
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-4 text-xs text-[#718096] tabular-nums whitespace-nowrap">
                      {formatCreatedDate(entry.createdAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[#102C54] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#4A5568] capitalize whitespace-nowrap">
                      {entry.targetType}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#4A5568] max-w-md truncate">
                      {entry.details}
                    </td>
                    <td className="py-2.5 text-xs text-[#718096] whitespace-nowrap">
                      {entry.actorEmail || 'Admin'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
