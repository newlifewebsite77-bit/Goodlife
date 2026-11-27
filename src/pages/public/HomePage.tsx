import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Stethoscope,
  ScanLine,
  Activity,
  HeartPulse,
  FlaskConical,
  Waves,
  Star,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  GENERATED_IMAGES,
  PRICE_DISCLAIMER,
  SAMPLE_DEMO_TESTIMONIALS,
  SERVICE_CATEGORIES,
} from '../../config/businessConfig';
import { SafeImage } from '../../components/SafeImage';
import { ClinicMap } from '../../components/ClinicMap';
import { formatINR, formatWhatsAppNumber } from '../../utils/bookingLogic';
import type { ServiceCategory } from '../../types';

const CATEGORY_ICONS: Record<ServiceCategory, React.ComponentType<{ className?: string }>> = {
  'MRI Scan': ScanLine,
  'CT Scan': Activity,
  Ultrasound: Waves,
  'Digital X-Ray': Stethoscope,
  Pathology: FlaskConical,
  'Cardiac Diagnostics': HeartPulse,
};

const WHY_CHOOSE_ITEMS = [
  {
    num: '01.',
    title: 'Modern Diagnostic Technology',
    description:
      'Structured imaging and laboratory suites designed to support clear diagnostic reporting across MRI, CT, ultrasound, X-ray, cardiac, and blood testing.',
  },
  {
    num: '02.',
    title: 'Professional Healthcare Team',
    description:
      'Attentive technologists, phlebotomists, and front-desk coordinators focused on calm, respectful patient handling at every stage.',
  },
  {
    num: '03.',
    title: 'Convenient Appointment Booking',
    description:
      'Request preferred time slots online in under two minutes with instant booking reference IDs and optional WhatsApp coordination.',
  },
  {
    num: '04.',
    title: 'Patient-Focused Service',
    description:
      'Clear pre-test preparation instructions, calm waiting spaces, and home sample collection requests for eligible pathology panels.',
  },
  {
    num: '05.',
    title: 'Transparent Pricing',
    description:
      'Published indicative test rates so patients know expected pricing upfront and can confirm final charges directly with the centre.',
  },
];

export const HomePage: React.FC = () => {
  const { services, gallery, settings } = useApp();
  const activeServices = services.filter((s) => s.active);
  const featuredTests = activeServices.filter((s) => s.featured).slice(0, 6);
  const galleryPreview = gallery.slice(0, 4);

  const waNumber = formatWhatsAppNumber(settings.whatsappCountryCode, settings.whatsappNumber);
  const waQuickLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${settings.businessName}, I would like to enquire about a diagnostic appointment.`
  )}`;

  return (
    <div>
      {/* SECTION A — HERO */}
      <section className="relative bg-[#102C54] text-white overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={GENERATED_IMAGES.heroMri}
            alt="Modern MRI diagnostic suite at GOOD SCAN IMAGING"
            loading="eager"
            className="w-full h-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102C54] via-[#102C54]/90 to-[#102C54]/45" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#20B8CF] tracking-wide mb-4">
              {settings.businessName} · Diagnostic Imaging &amp; Pathology Centre
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] tracking-tight text-white mb-6">
              Your Health Deserves Accurate Diagnosis.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl mb-9">
              Advanced diagnostic imaging and pathology services supported by modern technology and experienced healthcare professionals.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                Book an Appointment
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Explore Our Services
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Editable Demo Trust Information Strip */}
        <div className="relative bg-[#0A1D3A]/85 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm text-slate-200">
              {settings.trustStripItems.map((claim, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="font-mono text-[#20B8CF] text-xs font-semibold tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="font-medium">{claim}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B — DIAGNOSTIC SERVICES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
              Diagnostic Departments
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight">
              Comprehensive Imaging &amp; Pathology Services
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:text-[#102C54] transition-colors whitespace-nowrap"
          >
            View full test directory ({activeServices.length} tests)
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICE_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.name];
            const categoryCount = activeServices.filter((s) => s.category === category.name).length;
            const lowestPrice = activeServices
              .filter((s) => s.category === category.name)
              .reduce((min, s) => (s.price < min ? s.price : min), Infinity);

            return (
              <article
                key={category.name}
                className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden flex flex-col hover:border-[#1677D2]/50 transition-colors"
              >
                <div className="aspect-[16/10] bg-[#EBF2FA] overflow-hidden">
                  <SafeImage
                    src={category.imageUrl}
                    alt={`${category.shortLabel} suite at ${settings.businessName}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#718096] mb-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1677D2]">
                      <Icon className="w-4 h-4" />
                      {categoryCount} Tests Available
                    </span>
                    {Number.isFinite(lowestPrice) && (
                      <span className="font-mono tabular-nums text-[#4A5568]">
                        From {formatINR(lowestPrice)}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#102C54] mb-2">
                    {category.shortLabel}
                  </h3>
                  <p className="text-sm text-[#718096] leading-relaxed mb-6 flex-1">
                    {category.summary}
                  </p>
                  <div className="flex items-center gap-3 pt-4 border-t border-[#EBF2FA]">
                    <Link
                      to={`/services?category=${encodeURIComponent(category.name)}`}
                      className="flex-1 text-center px-3.5 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-lg transition-colors whitespace-nowrap"
                    >
                      View Details
                    </Link>
                    <Link
                      to={`/book?category=${encodeURIComponent(category.name)}`}
                      className="flex-1 text-center px-3.5 py-2 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION C — WHY CHOOSE US */}
      <section className="bg-white border-y border-[#E2EAF4] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
              Why Choose {settings.businessName}
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight mb-3">
              Designed Around Clarity, Comfort, and Timely Coordination
            </h2>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
              Every diagnostic touchpoint—from test discovery to online slot requests—is structured to minimise friction for patients and referring clinicians.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.num} className="pt-5 border-t border-[#DCE6F2]">
                <p className="font-mono text-xs font-semibold text-[#1677D2] mb-2">
                  {item.num}
                </p>
                <h3 className="font-display font-bold text-base text-[#102C54] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#718096] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D — FEATURED TESTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
              Popular Diagnostic Tests
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight">
              Featured Scans &amp; Blood Panels
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:text-[#102C54] whitespace-nowrap"
          >
            Browse all tests &amp; prices
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <p className="text-xs text-[#4A5568] bg-white border border-[#DCE6F2] rounded-lg px-4 py-3 mb-8">
          {PRICE_DISCLAIMER}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredTests.map((test) => (
            <div
              key={test.id}
              className="bg-white border border-[#DCE6F2] rounded-xl p-6 flex flex-col justify-between hover:border-[#1677D2]/50 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs text-[#718096] mb-2">
                  <span>{test.category}</span>
                  <span>{test.estimatedDuration}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-[#102C54] mb-2">
                  {test.name}
                </h3>
                <p className="text-sm text-[#718096] leading-relaxed mb-5 line-clamp-2">
                  {test.description}
                </p>
              </div>
              <div className="pt-4 border-t border-[#EBF2FA] flex items-center justify-between gap-3">
                <div>
                  <span className="block text-[11px] text-[#718096]">Indicative Demo Price</span>
                  <span className="font-mono font-bold text-lg text-[#102C54] tabular-nums">
                    {formatINR(test.price)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/services/${test.id}`}
                    className="px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Details
                  </Link>
                  <Link
                    to={`/book?service=${encodeURIComponent(test.id)}`}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
                  >
                    Book
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION E — ABOUT US */}
      <section className="bg-white border-y border-[#E2EAF4] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
            <div className="rounded-xl overflow-hidden border border-[#DCE6F2] bg-[#EBF2FA] min-h-[300px]">
              <SafeImage
                src={GENERATED_IMAGES.clinicReception}
                alt="Patient reception lounge at GOOD SCAN IMAGING"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
                About {settings.businessName}
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight mb-4">
                A Modern Diagnostic Centre Experience Built for Clarity
              </h2>
              <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed mb-4">
                {settings.businessName} is a sample diagnostic imaging and pathology centre showcasing a complete digital patient journey—covering MRI, CT, Ultrasound, Digital X-Ray, Cardiac Diagnostics, and Clinical Pathology.
              </p>
              <p className="text-sm text-[#718096] leading-relaxed mb-6">
                All clinic details, test rates, opening hours, branch options, and WhatsApp templates are managed live from the Admin Console so real diagnostic centres can onboard quickly without editing source code.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to="/about"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#102C54] hover:bg-[#0A1D3A] rounded-lg transition-colors whitespace-nowrap"
                >
                  Read More About Us
                </Link>
                <Link
                  to="/contact"
                  className="px-5 py-2.5 text-sm font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-lg transition-colors whitespace-nowrap"
                >
                  Contact Our Team
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION F — GALLERY PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
              Facility &amp; Equipment Showcase
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight">
              Inside Our Diagnostic Suites
            </h2>
          </div>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1677D2] hover:text-[#102C54] whitespace-nowrap"
          >
            Explore full gallery
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {galleryPreview.map((item) => (
            <Link
              key={item.id}
              to="/gallery"
              className="group bg-white border border-[#DCE6F2] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#EBF2FA] overflow-hidden">
                <SafeImage
                  src={item.mediaUrl}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#718096] mb-1">
                  {item.category}
                  {item.isIllustrativeDemo ? ' · Illustrative Image' : ''}
                </p>
                <h3 className="font-display font-semibold text-sm text-[#102C54] truncate">
                  {item.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION G — PATIENT EXPERIENCE (CLEARLY MARKED SAMPLE/DEMO) */}
      <section className="bg-white border-y border-[#E2EAF4] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
                Patient Experience · Sample Demo Testimonials
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight">
                Illustrative Patient Feedback Examples
              </h2>
            </div>
            <p className="text-xs text-[#718096] max-w-sm">
              Note: The entries below are clearly labelled demonstration samples for preview purposes, not verified customer reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_DEMO_TESTIMONIALS.map((item) => (
              <blockquote
                key={item.id}
                className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-[#1B293B] leading-relaxed mb-6">
                  “{item.quote}”
                </p>
                <footer className="pt-4 border-t border-[#DCE6F2]">
                  <p className="font-display font-semibold text-sm text-[#102C54]">
                    {item.author}
                  </p>
                  <p className="text-xs text-[#718096] mt-0.5">{item.context}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION H — GOOGLE REVIEWS & INTERACTIVE LOCATION MAP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
              Location &amp; Google Reviews
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight">
              Find Our Diagnostic Centre
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={settings.googleBusinessProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#102C54] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors whitespace-nowrap"
            >
              View Google Business Profile
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={settings.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102C54] hover:bg-[#0A1D3A] rounded-lg transition-colors whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5 text-amber-400" />
              Write a Review
            </a>
          </div>
        </div>

        <ClinicMap settings={settings} />
      </section>

      {/* SECTION I — CONTACT STRIP */}
      <section className="bg-white border-t border-[#E2EAF4] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
                Direct Centre Desk (Demo Details)
              </p>
              <h2 className="font-display font-bold text-2xl text-[#102C54] mb-3">
                Need Help Choosing the Right Scan or Panel?
              </h2>
              <p className="text-sm text-[#718096] leading-relaxed mb-6">
                Reach our reception desk by phone, WhatsApp, or book your preferred diagnostic time slot online.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/book"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
                >
                  Book Appointment
                </Link>
                <a
                  href={waQuickLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-5">
                <Phone className="w-5 h-5 text-[#1677D2] mb-2.5" />
                <p className="text-xs text-[#718096] mb-1">Phone &amp; Reception</p>
                <p className="font-display font-semibold text-sm text-[#102C54]">{settings.phone}</p>
              </div>
              <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-5">
                <MessageCircle className="w-5 h-5 text-[#15803D] mb-2.5" />
                <p className="text-xs text-[#718096] mb-1">WhatsApp Desk</p>
                <p className="font-mono font-semibold text-sm text-[#102C54] tabular-nums">
                  +{settings.whatsappCountryCode} {settings.whatsappNumber}
                </p>
              </div>
              <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-5">
                <Mail className="w-5 h-5 text-[#1677D2] mb-2.5" />
                <p className="text-xs text-[#718096] mb-1">Email Address</p>
                <p className="font-medium text-xs sm:text-[13px] text-[#102C54] break-words">
                  {settings.email}
                </p>
              </div>
              <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-5">
                <Clock className="w-5 h-5 text-[#1677D2] mb-2.5" />
                <p className="text-xs text-[#718096] mb-1">Opening Hours</p>
                <p className="font-medium text-sm text-[#102C54]">{settings.openingHours}</p>
              </div>
              <div className="sm:col-span-2 bg-[#F4F8FC] border border-[#DCE6F2] rounded-xl p-5 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#1677D2] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#718096] mb-1">Centre Address (Sample Demo Location)</p>
                  <p className="font-medium text-sm text-[#102C54]">{settings.address}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
