import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SERVICES } from '../config/businessConfig';
import type { Appointment } from '../types';
import {
  computeAppointmentTrends,
  computeDashboardStats,
  filterAndSortServices,
  filterAppointments,
  formatCreatedDate,
  mapAppointmentsToExportRows,
} from './catalogLogic';

const sampleAppointments: Appointment[] = [
  {
    id: '1',
    bookingId: 'GSI-20261126-AA11B',
    userId: 'u1',
    customerName: 'Priya Nair',
    phone: '9876500001',
    email: 'priya@example.com',
    serviceId: 'mri-brain',
    serviceName: 'MRI Brain',
    serviceCategory: 'MRI Scan',
    priceAtBooking: 3500,
    appointmentDate: '2026-11-26',
    appointmentTime: '09:30 AM',
    age: '31',
    gender: 'Female',
    branch: 'Main Diagnostic Centre (Demo)',
    homeCollection: false,
    additionalMessage: '',
    status: 'Pending',
    adminNotes: '',
    createdAt: '2026-11-26T08:00:00Z',
  },
  {
    id: '2',
    bookingId: 'GSI-20261125-CC22D',
    userId: 'u2',
    customerName: 'Rohan Verma',
    phone: '9876500002',
    email: 'rohan@example.com',
    serviceId: 'cbc',
    serviceName: 'CBC',
    serviceCategory: 'Pathology',
    priceAtBooking: 350,
    appointmentDate: '2026-11-25',
    appointmentTime: '08:30 AM',
    age: '42',
    gender: 'Male',
    branch: 'Main Diagnostic Centre (Demo)',
    homeCollection: true,
    additionalMessage: 'Morning visit',
    status: 'Completed',
    adminNotes: 'Sample collected on time',
    createdAt: '2026-11-25T07:00:00Z',
  },
];

test('DEFAULT_SERVICES contains all 30 diagnostic tests across 6 categories', () => {
  assert.equal(DEFAULT_SERVICES.length, 30);
  const categories = new Set(DEFAULT_SERVICES.map((s) => s.category));
  assert.equal(categories.size, 6);
});

test('filterAndSortServices filters by category, search, and sorts by price ascending', () => {
  const mriResults = filterAndSortServices(DEFAULT_SERVICES, {
    category: 'MRI Scan',
    search: '',
    sortBy: 'price-asc',
    activeOnly: true,
  });
  assert.equal(mriResults.length, 5);
  assert.equal(mriResults[0].price, 3500);
  assert.equal(mriResults[mriResults.length - 1].name, 'MRI Whole Spine');

  const brainSearch = filterAndSortServices(DEFAULT_SERVICES, {
    category: 'All',
    search: 'brain',
    sortBy: 'default',
    activeOnly: true,
  });
  assert.equal(brainSearch.length, 2); // MRI Brain + CT Brain
});

test('filterAppointments filters by booking ID, date range, and status', () => {
  const byId = filterAppointments(sampleAppointments, {
    search: 'AA11B',
    status: 'All',
    serviceName: 'All',
    dateFrom: '',
    dateTo: '',
  });
  assert.equal(byId.length, 1);
  assert.equal(byId[0].customerName, 'Priya Nair');

  const completedOnly = filterAppointments(sampleAppointments, {
    search: '',
    status: 'Completed',
    serviceName: 'All',
    dateFrom: '2026-11-24',
    dateTo: '2026-11-26',
  });
  assert.equal(completedOnly.length, 1);
  assert.equal(completedOnly[0].serviceName, 'CBC');
});

test('computeDashboardStats & trends calculate exact counts', () => {
  const stats = computeDashboardStats(sampleAppointments, 12, '2026-11-26');
  assert.equal(stats.totalBookings, 2);
  assert.equal(stats.todaysBookings, 1);
  assert.equal(stats.pendingCount, 1);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.totalCustomers, 12);

  const trends = computeAppointmentTrends(sampleAppointments, 7, new Date('2026-11-26T12:00:00Z'));
  assert.equal(trends.length, 7);
  assert.equal(trends[trends.length - 1].bookings, 1);
  assert.equal(trends[trends.length - 2].completed, 1);
});

test('mapAppointmentsToExportRows preserves priceAtBooking snapshot and all required Excel columns', () => {
  const rows = mapAppointmentsToExportRows(sampleAppointments);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]['Booking ID'], 'GSI-20261126-AA11B');
  assert.equal(rows[0]['Price at Booking (INR)'], 3500);
  assert.equal(rows[1]['Admin Notes'], 'Sample collected on time');
});

test('formatCreatedDate preserves `this` binding on Firestore-like Timestamp objects (no toMillis error)', () => {
  class FakeFirestoreTimestamp {
    private ms: number;
    constructor(ms: number) {
      this.ms = ms;
    }
    toMillis(): number {
      return this.ms;
    }
    toDate(): Date {
      return new Date(this.toMillis());
    }
  }

  const ts = new FakeFirestoreTimestamp(Date.UTC(2026, 10, 26, 10, 0, 0));
  const formatted = formatCreatedDate(ts);
  assert.notEqual(formatted, '—');
  assert.ok(formatted.includes('2026'));

  assert.equal(formatCreatedDate(null), '—');
  assert.equal(formatCreatedDate(undefined), '—');
  assert.notEqual(formatCreatedDate({ seconds: 1795687200 }), '—');
});
