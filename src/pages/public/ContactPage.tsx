import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ClinicMap } from '../../components/ClinicMap';
import { submitContactInquiry } from '../../services/appointmentService';
import { formatWhatsAppNumber, isValidEmail, isValidPhone } from '../../utils/bookingLogic';

export const ContactPage: React.FC = () => {
  const { settings } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Test Pricing & Slot Enquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const waNumber = formatWhatsAppNumber(settings.whatsappCountryCode, settings.whatsappNumber);
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${settings.businessName}, I have a question regarding diagnostic services.`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid phone number (7 to 15 digits).');
      return;
    }
    if (email.trim() && !isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please enter a brief message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactInquiry({ name, phone, email, subject, message });
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
          Contact Us (Demo Details Editable in Admin)
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#102C54] tracking-tight mb-3">
          Get in Touch With {settings.businessName}
        </h1>
        <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed">
          Have questions about scan preparation, home collection eligibility, or confirming current prices? Reach our reception desk below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#718096]">Telephone</p>
                <p className="font-display font-semibold text-sm text-[#102C54]">{settings.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#718096]">WhatsApp Desk</p>
                <p className="font-mono font-semibold text-sm text-[#102C54] tabular-nums">
                  +{settings.whatsappCountryCode} {settings.whatsappNumber}
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold text-[#15803D] hover:underline mt-1"
                >
                  Open WhatsApp Click-to-Chat →
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#718096]">Email</p>
                <p className="font-medium text-sm text-[#102C54] break-all">{settings.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#718096]">Opening Hours</p>
                <p className="font-medium text-sm text-[#102C54]">{settings.openingHours}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-[#718096]">Centre Address (Demo Location)</p>
                <p className="font-medium text-sm text-[#102C54]">{settings.address}</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white border border-[#DCE6F2] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display font-bold text-xl text-[#102C54]">Send an Enquiry</h2>

          {submitted && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Your enquiry has been recorded. Our desk team will follow up shortly.</span>
            </div>
          )}

          {error && (
            <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Full Name *
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Phone Number *
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Email (Optional)
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#102C54] mb-1.5">
                Topic
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-[#102C54] mb-1.5">
              Message *
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              placeholder="How can we assist you? Please avoid sharing sensitive medical reports in this enquiry form."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>

      <ClinicMap settings={settings} />
    </div>
  );
};
