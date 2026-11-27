import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  ExternalLink,
  CheckCircle2,
  Search,
  Sheet,
} from 'lucide-react';
import { subscribeAllAppointments } from '../../services/appointmentService';
import { exportAppointmentsToGoogleSheet } from '../../services/workspaceService';
import { logAdminActivity } from '../../services/settingsService';
import { filterAppointments, formatCreatedDate } from '../../utils/catalogLogic';
import { downloadAppointmentsCsv, downloadAppointmentsExcel } from '../../utils/exportExcel';
import { formatINR } from '../../utils/bookingLogic';
import { StatusText } from '../../components/StatusText';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { Appointment, AppointmentStatus } from '../../types';

type ReportPreset =
  | 'all'
  | 'today'
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled'
  | 'Cancellation Requested';

export const AdminReportsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<ReportPreset>('all');
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Google Sheets export confirmation state
  const [sheetsConfirmOpen, setSheetsConfirmOpen] = useState(false);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [createdSheetUrl, setCreatedSheetUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

  const applyPreset = (nextPreset: ReportPreset) => {
    setPreset(nextPreset);
    const todayIso = new Date().toISOString().slice(0, 10);
    if (nextPreset === 'today') {
      setDateFrom(todayIso);
      setDateTo(todayIso);
    } else {
      setDateFrom('');
      setDateTo('');
    }
  };

  const statusForFilter: AppointmentStatus | 'All' =
    preset === 'all' || preset === 'today' ? 'All' : preset;

  const filtered = useMemo(
    () =>
      filterAppointments(appointments, {
        search,
        status: statusForFilter,
        serviceName: serviceFilter,
        dateFrom,
        dateTo,
      }),
    [appointments, search, statusForFilter, serviceFilter, dateFrom, dateTo]
  );

  const totalIndicativeValue = useMemo(
    () => filtered.reduce((sum, item) => sum + (Number(item.priceAtBooking) || 0), 0),
    [filtered]
  );

  const handleExcelDownload = async () => {
    downloadAppointmentsExcel(filtered, `good-scan-${preset.toLowerCase().replace(/\s+/g, '-')}`);
    await logAdminActivity({
      action: 'Exported Excel Report',
      targetType: 'report',
      targetId: preset,
      details: `Exported ${filtered.length} appointment records (.xlsx)`,
    });
    setNotice(`Downloaded Excel workbook (${filtered.length} rows).`);
  };

  const handleCsvDownload = async () => {
    downloadAppointmentsCsv(filtered, `good-scan-${preset.toLowerCase().replace(/\s+/g, '-')}`);
    await logAdminActivity({
      action: 'Exported CSV Report',
      targetType: 'report',
      targetId: preset,
      details: `Exported ${filtered.length} appointment records (.csv)`,
    });
    setNotice(`Downloaded CSV report (${filtered.length} rows).`);
  };

  const handleConfirmGoogleSheetsExport = async () => {
    setSheetsLoading(true);
    setError(null);
    setCreatedSheetUrl(null);
    try {
      const result = await exportAppointmentsToGoogleSheet(
        filtered,
        `GOOD SCAN IMAGING — ${preset.toUpperCase()} Report`
      );
      setCreatedSheetUrl(result.spreadsheetUrl);
      await logAdminActivity({
        action: 'Exported to Google Sheets',
        targetType: 'report',
        targetId: result.spreadsheetId,
        details: `Created Google Sheet with ${filtered.length} rows.`,
      });
      setNotice(`Created Google Spreadsheet with ${filtered.length} appointment records.`);
      setSheetsConfirmOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google Sheets export failed. Please allow popup authorization and try again.'
      );
      setSheetsConfirmOpen(false);
    } finally {
      setSheetsLoading(false);
    }
  };

  const presets: { key: ReportPreset; label: string }[] = [
    { key: 'all', label: 'All Bookings' },
    { key: 'today', label: "Today's Bookings" },
    { key: 'Pending', label: 'Pending' },
    { key: 'Confirmed', label: 'Confirmed' },
    { key: 'Completed', label: 'Completed' },
    { key: 'Cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102C54]">
            Booking Reports &amp; Data Export
          </h1>
          <p className="text-sm text-[#718096] mt-1">
            Filter appointments by status, date range, or test and export to Excel (.xlsx), CSV, or Google Sheets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExcelDownload}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#102C54] hover:bg-[#0A1D3A] rounded-lg transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleCsvDownload}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#102C54] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setSheetsConfirmOpen(true)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors disabled:opacity-50"
          >
            <Sheet className="w-4 h-4" />
            Export to Google Sheets
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          {createdSheetUrl && (
            <a
              href={createdSheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              Open Google Sheet <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Preset Tabs */}
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => applyPreset(p.key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              preset === p.key
                ? 'bg-[#102C54] text-white border-[#102C54]'
                : 'bg-white text-[#4A5568] border-[#DCE6F2] hover:bg-[#F4F8FC]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Filters + Summary */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, phone, ID..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <select
            aria-label="Filter report by test"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
          >
            <option value="All">All Diagnostic Tests</option>
            {serviceNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Start date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
          />
          <input
            type="date"
            aria-label="End date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EEF3F9] text-sm">
          <div className="text-[#4A5568]">
            Matched records:{' '}
            <strong className="text-[#102C54] tabular-nums">{filtered.length}</strong>
          </div>
          <div className="text-[#4A5568]">
            Indicative Demo Booking Total:{' '}
            <strong className="text-[#102C54] tabular-nums">
              {formatINR(totalIndicativeValue)}
            </strong>
          </div>
        </div>
      </div>

      {/* Preview Table */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-[#718096]">Loading report data...</p>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#718096]">
            No appointments match the selected report filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FBFF] border-b border-[#E2EAF4] text-xs font-semibold text-[#718096] uppercase tracking-wider">
                  <th className="py-3 px-4">Booking ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Test Name</th>
                  <th className="py-3 px-4">Indicative Price</th>
                  <th className="py-3 px-4">Appointment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9] text-sm">
                {filtered.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#102C54] whitespace-nowrap">
                      {a.bookingId}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#102C54] whitespace-nowrap">
                      {a.customerName}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4A5568] tabular-nums whitespace-nowrap">
                      {a.phone}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#1B293B]">
                      {a.serviceName}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#102C54] tabular-nums whitespace-nowrap">
                      {formatINR(a.priceAtBooking)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4A5568] tabular-nums whitespace-nowrap">
                      {a.appointmentDate} · {a.appointmentTime}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={a.status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-[#718096] tabular-nums whitespace-nowrap">
                      {formatCreatedDate(a.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit Confirmation Gate before Google Sheets API Mutation */}
      <ConfirmDialog
        open={sheetsConfirmOpen}
        title="Export Report to Google Sheets?"
        description={`This will create a new Google Spreadsheet in your Google Drive containing ${filtered.length} filtered booking record(s). You may be asked to authorize Google Sheets access in a secure popup window.`}
        confirmLabel="Create Google Sheet"
        loading={sheetsLoading}
        onConfirm={handleConfirmGoogleSheetsExport}
        onCancel={() => setSheetsConfirmOpen(false)}
      />
    </div>
  );
};
