import React, { useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  X,
} from 'lucide-react';
import type { Appointment, BusinessSettings } from '../types';
import { buildWhatsAppBookingUrl, formatINR } from '../utils/bookingLogic';
import { addAppointmentToGoogleCalendar } from '../services/workspaceService';
import { ConfirmDialog } from './ConfirmDialog';

interface BookingSuccessModalProps {
  appointment: Appointment | null;
  settings: BusinessSettings;
  onClose: () => void;
}

export const BookingSuccessModal: React.FC<BookingSuccessModalProps> = ({
  appointment,
  settings,
  onClose,
}) => {
  const [confirmCalOpen, setConfirmCalOpen] = useState(false);
  const [calLoading, setCalLoading] = useState(false);
  const [calLink, setCalLink] = useState<string | null>(null);
  const [calError, setCalError] = useState<string | null>(null);

  if (!appointment) return null;

  const whatsappUrl = buildWhatsAppBookingUrl(appointment, settings);

  const handleConfirmCalendar = async () => {
    setCalLoading(true);
    setCalError(null);
    try {
      const res = await addAppointmentToGoogleCalendar(appointment, settings);
      setCalLink(res.htmlLink);
      setConfirmCalOpen(false);
    } catch (err: unknown) {
      setCalError(
        err instanceof Error ? err.message : 'Unable to add event to Google Calendar.'
      );
      setConfirmCalOpen(false);
    } finally {
      setCalLoading(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C54]/55 backdrop-blur-[2px] p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-success-heading"
      >
        <div className="bg-white border border-[#DCE6F2] rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-xl my-8">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-700" />
              </div>
              <div>
                <h2
                  id="booking-success-heading"
                  className="text-lg sm:text-xl font-bold font-display text-[#102C54]"
                >
                  Appointment Request Submitted Successfully!
                </h2>
                <p className="text-xs text-[#718096] mt-0.5">
                  Saved securely in our appointment system · Status: Pending
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking confirmation"
              className="text-[#718096] hover:text-[#102C54] p-1 rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg p-4 mb-5">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#DCE6F2]">
              <span className="text-xs text-[#718096]">Booking Reference ID</span>
              <span className="font-mono font-semibold text-sm text-[#102C54] tabular-nums">
                {appointment.bookingId}
              </span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-[#718096]">Patient Name</dt>
                <dd className="font-medium text-[#1B293B]">{appointment.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Mobile Number</dt>
                <dd className="font-mono text-xs text-[#1B293B] tabular-nums pt-0.5">
                  {appointment.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Selected Test</dt>
                <dd className="font-medium text-[#1B293B]">{appointment.serviceName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Indicative Demo Price</dt>
                <dd className="font-mono font-semibold text-[#102C54] tabular-nums">
                  {formatINR(appointment.priceAtBooking)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Preferred Date &amp; Time</dt>
                <dd className="font-medium text-[#1B293B] tabular-nums">
                  {appointment.appointmentDate} · {appointment.appointmentTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#718096]">Branch / Collection</dt>
                <dd className="font-medium text-[#1B293B]">
                  {appointment.homeCollection ? 'Home Sample Collection' : appointment.branch}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Send Booking Details on WhatsApp
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
            <p className="text-[11px] text-[#718096] text-center leading-snug">
              Opens WhatsApp Click-to-Chat with a prefilled booking summary. Please press Send inside WhatsApp to message the centre. Your booking is already saved regardless of WhatsApp.
            </p>

            <div className="pt-1">
              {calLink ? (
                <a
                  href={calLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F4F8FC] border border-[#1677D2]/30 text-[#1677D2] text-sm font-semibold rounded-lg hover:bg-[#E7EFF8] transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Added to Google Calendar — Open Event
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCalOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#DCE6F2] text-[#102C54] text-sm font-semibold rounded-lg hover:bg-[#F4F8FC] transition-colors"
                >
                  <CalendarPlus className="w-4 h-4 text-[#1677D2]" />
                  Add Reminder to Google Calendar
                </button>
              )}
              {calError && (
                <p className="text-xs text-red-700 mt-2 text-center">{calError}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full px-4 py-2.5 text-sm font-medium text-[#4A5568] hover:text-[#102C54] transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCalOpen}
        title="Add Appointment to Google Calendar?"
        description={`Create a calendar event on your primary Google Calendar for ${appointment.serviceName} on ${appointment.appointmentDate} at ${appointment.appointmentTime} (${settings.businessName})?`}
        confirmLabel="Add to Calendar"
        loading={calLoading}
        onConfirm={handleConfirmCalendar}
        onCancel={() => setConfirmCalOpen(false)}
      />
    </>
  );
};
