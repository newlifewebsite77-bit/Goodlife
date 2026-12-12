import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AlertCircle, Calendar, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { PRICE_DISCLAIMER } from '../../config/businessConfig';
import { createAppointment } from '../../services/appointmentService';
import type { Appointment, GenderOption } from '../../types';
import {
  buildDuplicateSubmissionSignature,
  formatINR,
  validateBookingForm,
  type BookingFormValues,
  type BookingValidationErrors,
} from '../../utils/bookingLogic';
import { BookingSuccessModal } from '../../components/BookingSuccessModal';

export const BookAppointmentPage: React.FC = () => {
  const { services, settings, user, userProfile, firebaseConfigured } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);
  const preselectedServiceId = searchParams.get('service') || '';
  const preselectedCategory = searchParams.get('category') || '';

  const defaultServiceId = useMemo(() => {
    if (preselectedServiceId && activeServices.some((s) => s.id === preselectedServiceId)) {
      return preselectedServiceId;
    }
    if (preselectedCategory) {
      const firstInCat = activeServices.find((s) => s.category === preselectedCategory);
      if (firstInCat) return firstInCat.id;
    }
    return '';
  }, [preselectedServiceId, preselectedCategory, activeServices]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const buildFreshFormValues = (serviceId = ''): BookingFormValues => ({
    customerName: '',
    phone: '',
    email: '',
    serviceId,
    appointmentDate: new Date().toISOString().slice(0, 10),
    appointmentTime: settings.timeSlots[0] || '09:30 AM',
    age: '',
    gender: '',
    branch: settings.branches[0] || 'Main Diagnostic Centre (Demo)',
    homeCollection: false,
    additionalMessage: '',
  });

  const [values, setValues] = useState<BookingFormValues>(() =>
    buildFreshFormValues(defaultServiceId)
  );

  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAppointment, setSubmittedAppointment] = useState<Appointment | null>(null);
  const lastSubmittedRef = useRef<{ sig: string; at: number } | null>(null);
  const appliedUrlServiceRef = useRef(Boolean(defaultServiceId));
  const appliedProfilePrefillRef = useRef(false);

  // Pre-fill signed-in user profile details once on load without re-filling after form reset
  useEffect(() => {
    if (!appliedProfilePrefillRef.current && (user || userProfile)) {
      appliedProfilePrefillRef.current = true;
      setValues((prev) => ({
        ...prev,
        customerName: prev.customerName || userProfile?.fullName || user?.displayName || '',
        phone: prev.phone || userProfile?.phone || '',
        email: prev.email || userProfile?.email || user?.email || '',
        age: prev.age || userProfile?.age || '',
        gender: prev.gender || userProfile?.gender || '',
      }));
    }
  }, [user, userProfile]);

  useEffect(() => {
    if (!appliedUrlServiceRef.current && defaultServiceId && !values.serviceId) {
      appliedUrlServiceRef.current = true;
      setValues((prev) => ({ ...prev, serviceId: defaultServiceId }));
    }
  }, [defaultServiceId, values.serviceId]);

  const resetBookingForm = () => {
    appliedUrlServiceRef.current = true;
    appliedProfilePrefillRef.current = true;
    setValues(buildFreshFormValues(''));
    setErrors({});
    setSubmitError(null);
    if (searchParams.has('service') || searchParams.has('category')) {
      setSearchParams({}, { replace: true });
    }
  };

  const selectedService = useMemo(
    () => activeServices.find((s) => s.id === values.serviceId) || null,
    [activeServices, values.serviceId]
  );

  const updateField = <K extends keyof BookingFormValues>(key: K, val: BookingFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validationErrors = validateBookingForm(values, todayIso);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError('Please review the highlighted fields before submitting.');
      return;
    }

    if (!selectedService) {
      setErrors({ serviceId: 'Please select a valid diagnostic test or service.' });
      return;
    }

    // Duplicate submission guard (within 60 seconds for identical payload)
    const sig = buildDuplicateSubmissionSignature(values);
    const now = Date.now();
    if (lastSubmittedRef.current && lastSubmittedRef.current.sig === sig && now - lastSubmittedRef.current.at < 60_000) {
      setSubmitError(
        'This exact appointment request was just submitted. Please check your booking confirmation or choose a different time slot.'
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const saved = await createAppointment(values, selectedService);
      lastSubmittedRef.current = { sig, at: Date.now() };
      setSubmittedAppointment(saved);
      resetBookingForm();
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to save your appointment right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!firebaseConfigured) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white border border-amber-200 rounded-xl p-8">
          <AlertCircle className="w-8 h-8 text-amber-600 mb-3" />
          <h1 className="font-display font-bold text-xl text-[#102C54] mb-2">
            Firebase Setup Required for Live Bookings
          </h1>
          <p className="text-sm text-[#4A5568] leading-relaxed">
            Firebase is not connected yet. Add your Firebase Web API key as{' '}
            <code>FIREBASE_API_KEY</code> (or <code>VITE_FIREBASE_API_KEY</code>) in Settings → Secrets and publish Firestore rules so appointment requests are securely persisted.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="max-w-3xl mb-10">
        <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
          Online Appointment Request
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#102C54] tracking-tight mb-3">
          Book a Diagnostic Scan or Blood Test
        </h1>
        <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed">
          Complete the form below to submit your appointment request. Your booking is saved immediately in Firestore with a unique Booking ID, followed by an optional WhatsApp Click-to-Chat summary and Google Calendar reminder.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Booking Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white border border-[#DCE6F2] rounded-xl p-6 sm:p-8 space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="booking-name" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="booking-name"
                name="customerName"
                type="text"
                required
                value={values.customerName}
                onChange={(e) => updateField('customerName', e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none ${
                  errors.customerName ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              />
              {errors.customerName && (
                <p className="text-xs text-red-600 mt-1">{errors.customerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="booking-phone" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                id="booking-phone"
                name="phone"
                type="tel"
                required
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none ${
                  errors.phone ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="booking-email" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Email Address (Optional)
              </label>
              <input
                id="booking-email"
                name="email"
                type="email"
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@example.com"
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none ${
                  errors.email ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="booking-service" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Select Test / Service <span className="text-red-600">*</span>
              </label>
              <select
                id="booking-service"
                name="serviceId"
                required
                value={values.serviceId}
                onChange={(e) => updateField('serviceId', e.target.value)}
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none ${
                  errors.serviceId ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              >
                <option value="">— Choose a diagnostic test —</option>
                {Array.from(new Set(activeServices.map((s) => s.category))).map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {activeServices
                      .filter((s) => s.category === cat)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {formatINR(s.price)} (Demo)
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              {errors.serviceId && (
                <p className="text-xs text-red-600 mt-1">{errors.serviceId}</p>
              )}
            </div>

            <div>
              <label htmlFor="booking-date" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Preferred Date <span className="text-red-600">*</span>
              </label>
              <input
                id="booking-date"
                name="appointmentDate"
                type="date"
                required
                min={todayIso}
                value={values.appointmentDate}
                onChange={(e) => updateField('appointmentDate', e.target.value)}
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none tabular-nums ${
                  errors.appointmentDate ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              />
              {errors.appointmentDate && (
                <p className="text-xs text-red-600 mt-1">{errors.appointmentDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="booking-time" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Preferred Time Slot <span className="text-red-600">*</span>
              </label>
              <select
                id="booking-time"
                name="appointmentTime"
                required
                value={values.appointmentTime}
                onChange={(e) => updateField('appointmentTime', e.target.value)}
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none ${
                  errors.appointmentTime ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              >
                <option value="">— Select time —</option>
                {settings.timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              {errors.appointmentTime && (
                <p className="text-xs text-red-600 mt-1">{errors.appointmentTime}</p>
              )}
            </div>

            <div>
              <label htmlFor="booking-age" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Age (Optional)
              </label>
              <input
                id="booking-age"
                name="age"
                type="number"
                min={0}
                max={125}
                value={values.age}
                onChange={(e) => updateField('age', e.target.value)}
                placeholder="e.g. 34"
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-[#F4F8FC] focus:bg-white focus:outline-none tabular-nums ${
                  errors.age ? 'border-red-500' : 'border-[#DCE6F2] focus:border-[#1677D2]'
                }`}
              />
              {errors.age && <p className="text-xs text-red-600 mt-1">{errors.age}</p>}
            </div>

            <div>
              <label htmlFor="booking-gender" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Gender (Optional)
              </label>
              <select
                id="booking-gender"
                name="gender"
                value={values.gender}
                onChange={(e) => updateField('gender', e.target.value as GenderOption)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DCE6F2] bg-[#F4F8FC] focus:bg-white focus:border-[#1677D2] focus:outline-none"
              >
                <option value="">Prefer not to specify</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            {settings.branches.length > 0 && (
              <div className="sm:col-span-2">
                <label htmlFor="booking-branch" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                  Select Branch
                </label>
                <select
                  id="booking-branch"
                  name="branch"
                  value={values.branch}
                  onChange={(e) => updateField('branch', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DCE6F2] bg-[#F4F8FC] focus:bg-white focus:border-[#1677D2] focus:outline-none"
                >
                  {settings.branches.map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 p-3.5 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg cursor-pointer">
                <input
                  name="homeCollection"
                  type="checkbox"
                  checked={values.homeCollection}
                  onChange={(e) => updateField('homeCollection', e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#1677D2]"
                />
                <div>
                  <span className="block text-sm font-semibold text-[#102C54]">
                    Request Home Sample Collection (Eligible Pathology Tests)
                  </span>
                  <span className="block text-xs text-[#718096] mt-0.5">
                    Our phlebotomy team will confirm availability for your area. Imaging scans (MRI, CT, Ultrasound, X-Ray) require visiting the centre.
                  </span>
                </div>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="booking-message" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Additional Message (Optional)
              </label>
              <textarea
                id="booking-message"
                name="additionalMessage"
                rows={3}
                maxLength={500}
                value={values.additionalMessage}
                onChange={(e) => updateField('additionalMessage', e.target.value)}
                placeholder="Preferred callback timing or accessibility notes (please do not enter sensitive medical history or prescriptions here)."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DCE6F2] bg-[#F4F8FC] focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
              {errors.additionalMessage && (
                <p className="text-xs text-red-600 mt-1">{errors.additionalMessage}</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EBF2FA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#718096] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1677D2] shrink-0" />
              {user
                ? `Linked to your account (${user.email}) for dashboard tracking.`
                : 'Booking as guest. Sign in to track and manage bookings in your Customer Portal.'}
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              {submitting ? 'Submitting Request...' : 'Submit Appointment Request'}
            </button>
          </div>
        </form>

        {/* Live Booking Summary Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
            <h2 className="font-display font-bold text-base text-[#102C54] mb-4">
              Selected Test Summary
            </h2>
            {selectedService ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#1677D2]">{selectedService.category}</p>
                  <p className="font-display font-bold text-lg text-[#102C54]">
                    {selectedService.name}
                  </p>
                </div>
                <div className="flex items-baseline justify-between py-3 border-y border-[#EBF2FA]">
                  <span className="text-xs text-[#718096]">Indicative Demo Price</span>
                  <span className="font-mono font-bold text-xl text-[#102C54] tabular-nums">
                    {formatINR(selectedService.price)}
                  </span>
                </div>
                <div className="text-xs text-[#4A5568] space-y-2">
                  <p>
                    <span className="font-semibold text-[#102C54]">Estimated Duration:</span>{' '}
                    {selectedService.estimatedDuration}
                  </p>
                  {selectedService.preparationInfo && (
                    <p className="leading-relaxed">
                      <span className="font-semibold text-[#102C54]">Preparation Note:</span>{' '}
                      {selectedService.preparationInfo}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#718096]">
                Select a diagnostic test or scan from the form to view its indicative price snapshot and preparation notes.
              </p>
            )}
            <p className="text-[11px] text-[#718096] mt-5 pt-4 border-t border-[#EBF2FA]">
              {PRICE_DISCLAIMER}
            </p>
          </div>

          <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 space-y-3 text-xs text-[#4A5568]">
            <h3 className="font-display font-bold text-sm text-[#102C54] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#1677D2]" />
              What Happens Next?
            </h3>
            <ul className="space-y-2 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
                Your request is saved immediately with status Pending and a unique Booking ID.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
                You can optionally send the prefilled summary on WhatsApp or save it to Google Calendar.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
                {user ? (
                  <span>
                    Track confirmation status anytime in your{' '}
                    <Link to="/dashboard" className="text-[#1677D2] font-semibold underline">
                      Customer Dashboard
                    </Link>
                    .
                  </span>
                ) : (
                  <span>
                    <Link to="/login" className="text-[#1677D2] font-semibold underline">
                      Sign in
                    </Link>{' '}
                    before booking if you want to manage and track your appointments online.
                  </span>
                )}
              </li>
            </ul>
          </div>
        </aside>
      </div>

      <BookingSuccessModal
        appointment={submittedAppointment}
        settings={settings}
        onClose={() => {
          setSubmittedAppointment(null);
          resetBookingForm();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
};
