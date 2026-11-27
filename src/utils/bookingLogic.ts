import type { Appointment, AppointmentStatus, BusinessSettings, GenderOption } from '../types';

export interface BookingFormValues {
  customerName: string;
  phone: string;
  email: string;
  serviceId: string;
  appointmentDate: string;
  appointmentTime: string;
  age: string;
  gender: GenderOption;
  branch: string;
  homeCollection: boolean;
  additionalMessage: string;
}

export type BookingValidationErrors = Partial<Record<keyof BookingFormValues, string>>;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function generateBookingId(now: Date = new Date()): string {
  const yyyy = now.getFullYear().toString();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `GSI-${yyyy}${mm}${dd}-${suffix}`;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-()+]/g, '');
  return /^[0-9]{7,15}$/.test(digits);
}

export function isValidEmail(email: string): boolean {
  if (!email.trim()) return true; // optional field
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateBookingForm(
  values: BookingFormValues,
  todayIso: string = new Date().toISOString().slice(0, 10)
): BookingValidationErrors {
  const errors: BookingValidationErrors = {};

  if (values.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  } else if (values.customerName.trim().length > 100) {
    errors.customerName = 'Full name must be 100 characters or fewer.';
  }

  if (!values.phone.trim()) {
    errors.phone = 'Mobile number is required.';
  } else if (!isValidPhone(values.phone)) {
    errors.phone = 'Enter a valid mobile number (7 to 15 digits).';
  }

  if (values.email.trim() && !isValidEmail(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.serviceId.trim()) {
    errors.serviceId = 'Please select a diagnostic test or service.';
  }

  if (!values.appointmentDate.trim()) {
    errors.appointmentDate = 'Please select a preferred appointment date.';
  } else if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(values.appointmentDate)) {
    errors.appointmentDate = 'Date must be in YYYY-MM-DD format.';
  } else if (values.appointmentDate < todayIso) {
    errors.appointmentDate = 'Appointment date cannot be in the past.';
  }

  if (!values.appointmentTime.trim()) {
    errors.appointmentTime = 'Please choose a preferred time slot.';
  }

  if (values.age.trim()) {
    const parsedAge = Number(values.age);
    if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 125) {
      errors.age = 'Please enter a valid age between 0 and 125.';
    }
  }

  if (values.additionalMessage.trim().length > 500) {
    errors.additionalMessage = 'Additional message must be 500 characters or fewer.';
  }

  return errors;
}

export function buildDuplicateSubmissionSignature(values: BookingFormValues): string {
  return [
    values.customerName.trim().toLowerCase(),
    values.phone.replace(/\D/g, ''),
    values.serviceId.trim(),
    values.appointmentDate.trim(),
    values.appointmentTime.trim(),
  ].join('|');
}

export function canCustomerRequestCancellation(status: AppointmentStatus): boolean {
  return status === 'Pending' || status === 'Confirmed';
}

export function isAllowedCustomerStatusTransition(
  currentStatus: AppointmentStatus,
  nextStatus: AppointmentStatus
): boolean {
  return canCustomerRequestCancellation(currentStatus) && nextStatus === 'Cancellation Requested';
}

export function formatWhatsAppNumber(countryCode: string, phone: string): string {
  const cleanDigits = phone.replace(/\D/g, '');
  const cleanCode = countryCode.replace(/\D/g, '');
  if (!cleanDigits) return '';
  if (cleanCode && !cleanDigits.startsWith(cleanCode) && cleanDigits.length <= 10) {
    return `${cleanCode}${cleanDigits}`;
  }
  return cleanDigits;
}

export function interpolateWhatsAppTemplate(
  template: string,
  appointment: Pick<
    Appointment,
    'bookingId' | 'customerName' | 'phone' | 'serviceName' | 'appointmentDate' | 'appointmentTime' | 'status'
  >,
  settings: Pick<BusinessSettings, 'businessName' | 'address' | 'phone'>
): string {
  return template
    .replace(/\[BUSINESS_NAME\]/g, settings.businessName)
    .replace(/\[BOOKING_ID\]/g, appointment.bookingId)
    .replace(/\[NAME\]/g, appointment.customerName)
    .replace(/\[PHONE\]/g, appointment.phone)
    .replace(/\[TEST_NAME\]/g, appointment.serviceName)
    .replace(/\[DATE\]/g, appointment.appointmentDate)
    .replace(/\[TIME\]/g, appointment.appointmentTime)
    .replace(/\[STATUS\]/g, appointment.status)
    .replace(/\[ADDRESS\]/g, settings.address)
    .replace(/\[PHONE_CLINIC\]/g, settings.phone);
}

export function buildWhatsAppBookingUrl(
  appointment: Pick<
    Appointment,
    'bookingId' | 'customerName' | 'phone' | 'serviceName' | 'appointmentDate' | 'appointmentTime' | 'status'
  >,
  settings: Pick<
    BusinessSettings,
    'businessName' | 'whatsappCountryCode' | 'whatsappNumber' | 'whatsappBookingTemplate' | 'address' | 'phone'
  >
): string {
  const targetNumber = formatWhatsAppNumber(settings.whatsappCountryCode, settings.whatsappNumber);
  const message = interpolateWhatsAppTemplate(
    settings.whatsappBookingTemplate,
    appointment,
    settings
  );
  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppCustomerUpdateUrl(
  appointment: Pick<
    Appointment,
    'bookingId' | 'customerName' | 'phone' | 'serviceName' | 'appointmentDate' | 'appointmentTime' | 'status'
  >,
  settings: Pick<
    BusinessSettings,
    'businessName' | 'whatsappCountryCode' | 'whatsappConfirmationTemplate' | 'address' | 'phone'
  >
): string {
  const targetNumber = formatWhatsAppNumber(settings.whatsappCountryCode, appointment.phone);
  const message = interpolateWhatsAppTemplate(
    settings.whatsappConfirmationTemplate,
    appointment,
    settings
  );
  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
