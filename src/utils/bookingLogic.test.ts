import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDuplicateSubmissionSignature,
  buildWhatsAppBookingUrl,
  formatINR,
  generateBookingId,
  isAllowedCustomerStatusTransition,
  validateBookingForm,
  type BookingFormValues,
} from './bookingLogic';
import { DEFAULT_BUSINESS_SETTINGS } from '../config/businessConfig';

const validValues: BookingFormValues = {
  customerName: 'Aarav Sharma',
  phone: '+91 98765 43210',
  email: 'aarav@example.com',
  serviceId: 'mri-brain',
  appointmentDate: '2026-12-10',
  appointmentTime: '09:30 AM',
  age: '34',
  gender: 'Male',
  branch: 'Main Diagnostic Centre (Demo)',
  homeCollection: false,
  additionalMessage: 'Morning slot preferred',
};

test('generateBookingId matches strict Firestore regex contract', () => {
  const id = generateBookingId(new Date('2026-11-26T10:00:00Z'));
  assert.match(id, /^GSI-20261126-[A-Z0-9]{5}$/);
});

test('validateBookingForm rejects empty required fields and past dates', () => {
  const errors = validateBookingForm(
    {
      ...validValues,
      customerName: '',
      phone: '123',
      email: 'not-an-email',
      serviceId: '',
      appointmentDate: '2026-11-01',
      appointmentTime: '',
    },
    '2026-11-26'
  );
  assert.ok(errors.customerName);
  assert.ok(errors.phone);
  assert.ok(errors.email);
  assert.ok(errors.serviceId);
  assert.ok(errors.appointmentDate);
  assert.ok(errors.appointmentTime);
});

test('validateBookingForm accepts valid booking payload with optional email blank', () => {
  const errors = validateBookingForm({ ...validValues, email: '' }, '2026-11-26');
  assert.deepEqual(errors, {});
});

test('customer status transitions only allow cancellation request from Pending or Confirmed', () => {
  assert.equal(isAllowedCustomerStatusTransition('Pending', 'Cancellation Requested'), true);
  assert.equal(isAllowedCustomerStatusTransition('Confirmed', 'Cancellation Requested'), true);
  assert.equal(isAllowedCustomerStatusTransition('Pending', 'Confirmed'), false);
  assert.equal(isAllowedCustomerStatusTransition('Confirmed', 'Completed'), false);
  assert.equal(isAllowedCustomerStatusTransition('Completed', 'Cancellation Requested'), false);
  assert.equal(isAllowedCustomerStatusTransition('Cancelled', 'Cancellation Requested'), false);
});

test('buildWhatsAppBookingUrl generates properly encoded wa.me link with booking summary', () => {
  const url = buildWhatsAppBookingUrl(
    {
      bookingId: 'GSI-20261126-AB12C',
      customerName: 'Aarav Sharma',
      phone: '9876543210',
      serviceName: 'MRI Brain',
      appointmentDate: '2026-12-10',
      appointmentTime: '09:30 AM',
      status: 'Pending',
    },
    DEFAULT_BUSINESS_SETTINGS
  );
  assert.ok(url.startsWith('https://wa.me/919800000000?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /GOOD SCAN IMAGING/);
  assert.match(decoded, /GSI-20261126-AB12C/);
  assert.match(decoded, /MRI Brain/);
  assert.match(decoded, /Status: Pending/);
});

test('buildDuplicateSubmissionSignature normalizes formatting differences', () => {
  const sigA = buildDuplicateSubmissionSignature(validValues);
  const sigB = buildDuplicateSubmissionSignature({
    ...validValues,
    customerName: '  aarav sharma ',
    phone: '91-98765-43210',
  });
  assert.equal(sigA, sigB);
});

test('formatINR formats Indian Rupee currency cleanly', () => {
  assert.equal(formatINR(3500), '₹3,500');
  assert.equal(formatINR(7000), '₹7,000');
});
