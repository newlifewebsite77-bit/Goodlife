import type { Appointment, AppointmentStatus, DiagnosticService, ServiceCategory } from '../types';

export type ServiceSortBy = 'default' | 'price-asc' | 'price-desc' | 'name-asc';

export interface ServiceFilterParams {
  category: ServiceCategory | 'All';
  search: string;
  sortBy: ServiceSortBy;
  activeOnly?: boolean;
}

export function filterAndSortServices(
  services: DiagnosticService[],
  params: ServiceFilterParams
): DiagnosticService[] {
  const q = params.search.trim().toLowerCase();
  const filtered = services.filter((service) => {
    if (params.activeOnly && !service.active) return false;
    if (params.category !== 'All' && service.category !== params.category) return false;
    if (q) {
      const matchesName = (service.name || '').toLowerCase().includes(q);
      const matchesCat = (service.category || '').toLowerCase().includes(q);
      const matchesDesc = (service.description || '').toLowerCase().includes(q);
      if (!matchesName && !matchesCat && !matchesDesc) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (params.sortBy === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (params.sortBy === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (params.sortBy === 'name-asc') {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
  return sorted;
}

export interface AppointmentFilterParams {
  search: string;
  status: AppointmentStatus | 'All';
  serviceName: string; // 'All' or specific serviceName
  dateFrom: string;
  dateTo: string;
}

export function filterAppointments(
  appointments: Appointment[],
  params: AppointmentFilterParams
): Appointment[] {
  const q = params.search.trim().toLowerCase();
  return appointments.filter((appt) => {
    if (params.status !== 'All' && appt.status !== params.status) return false;
    if (params.serviceName !== 'All' && appt.serviceName !== params.serviceName) return false;
    if (params.dateFrom && appt.appointmentDate < params.dateFrom) return false;
    if (params.dateTo && appt.appointmentDate > params.dateTo) return false;
    if (q) {
      const matchName = (appt.customerName || '').toLowerCase().includes(q);
      const matchPhone = (appt.phone || '').toLowerCase().includes(q);
      const matchId = (appt.bookingId || '').toLowerCase().includes(q);
      const matchTest = (appt.serviceName || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchId && !matchTest) return false;
    }
    return true;
  });
}

export interface AdminDashboardStats {
  totalBookings: number;
  todaysBookings: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  cancellationRequestedCount: number;
  totalCustomers: number;
}

export function computeDashboardStats(
  appointments: Appointment[],
  customerCount: number,
  todayIso: string = new Date().toISOString().slice(0, 10)
): AdminDashboardStats {
  let todaysBookings = 0;
  let pendingCount = 0;
  let confirmedCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let cancellationRequestedCount = 0;

  for (const appt of appointments) {
    if (appt.appointmentDate === todayIso) todaysBookings += 1;
    if (appt.status === 'Pending') pendingCount += 1;
    else if (appt.status === 'Confirmed') confirmedCount += 1;
    else if (appt.status === 'Completed') completedCount += 1;
    else if (appt.status === 'Cancelled') cancelledCount += 1;
    else if (appt.status === 'Cancellation Requested') cancellationRequestedCount += 1;
  }

  return {
    totalBookings: appointments.length,
    todaysBookings,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledCount,
    cancellationRequestedCount,
    totalCustomers: customerCount,
  };
}

export interface TrendDataPoint {
  date: string;
  label: string;
  bookings: number;
  completed: number;
}

export function computeAppointmentTrends(
  appointments: Appointment[],
  daysCount: number = 7,
  anchorDate: Date = new Date()
): TrendDataPoint[] {
  const buckets: Record<string, { bookings: number; completed: number; label: string }> = {};
  const orderedKeys: string[] = [];

  for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
    const d = new Date(anchorDate);
    d.setDate(d.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    buckets[iso] = { bookings: 0, completed: 0, label };
    orderedKeys.push(iso);
  }

  for (const appt of appointments) {
    const bucket = buckets[appt.appointmentDate];
    if (bucket) {
      bucket.bookings += 1;
      if (appt.status === 'Completed') bucket.completed += 1;
    }
  }

  return orderedKeys.map((date) => ({
    date,
    label: buckets[date].label,
    bookings: buckets[date].bookings,
    completed: buckets[date].completed,
  }));
}

export function formatCreatedDate(value: unknown): string {
  if (!value) return '—';
  try {
    if (typeof value === 'string') {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-IN');
    }
    if (typeof value === 'number') {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN');
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? '—' : value.toLocaleDateString('en-IN');
    }
    if (typeof value === 'object' && value !== null) {
      const maybeTs = value as { toDate?: () => Date; seconds?: number };
      if (typeof maybeTs.toDate === 'function') {
        const d = maybeTs.toDate();
        return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN');
      }
      if (typeof maybeTs.seconds === 'number') {
        const d = new Date(maybeTs.seconds * 1000);
        return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN');
      }
    }
  } catch {
    return '—';
  }
  return '—';
}

export interface ExportAppointmentRow {
  'Booking ID': string;
  'Customer Name': string;
  Phone: string;
  Email: string;
  'Test Name': string;
  'Test Category': string;
  'Price at Booking (INR)': number;
  'Appointment Date': string;
  'Appointment Time': string;
  Age: string;
  Gender: string;
  'Booking Status': string;
  'Created Date': string;
  'Admin Notes': string;
}

export function mapAppointmentsToExportRows(appointments: Appointment[]): ExportAppointmentRow[] {
  return appointments.map((a) => ({
    'Booking ID': a.bookingId,
    'Customer Name': a.customerName,
    Phone: a.phone,
    Email: a.email || '',
    'Test Name': a.serviceName,
    'Test Category': a.serviceCategory,
    'Price at Booking (INR)': a.priceAtBooking,
    'Appointment Date': a.appointmentDate,
    'Appointment Time': a.appointmentTime,
    Age: a.age || '',
    Gender: a.gender || '',
    'Booking Status': a.status,
    'Created Date': formatCreatedDate(a.createdAt),
    'Admin Notes': a.adminNotes || '',
  }));
}
