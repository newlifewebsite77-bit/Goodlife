import * as XLSX from 'xlsx';
import type { Appointment } from '../types';
import { mapAppointmentsToExportRows } from './catalogLogic';

export function downloadAppointmentsExcel(appointments: Appointment[], filenamePrefix = 'good-scan-bookings'): void {
  const rows = mapAppointmentsToExportRows(appointments);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Appointments');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${stamp}.xlsx`);
}

export function downloadAppointmentsCsv(appointments: Appointment[], filenamePrefix = 'good-scan-bookings'): void {
  const rows = mapAppointmentsToExportRows(appointments);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
