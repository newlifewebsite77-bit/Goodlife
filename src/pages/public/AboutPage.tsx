import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarCheck, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { GENERATED_IMAGES } from '../../config/businessConfig';
import { SafeImage } from '../../components/SafeImage';

export const AboutPage: React.FC = () => {
  const { settings } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
      <div className="max-w-3xl mb-12">
        <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
          About {settings.businessName}
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#102C54] tracking-tight mb-4">
          Modern Diagnostic Care Built on Clarity and Patient Respect
        </h1>
        <p className="text-base text-[#4A5568] leading-relaxed">
          {settings.businessName} is a demonstration diagnostic imaging and pathology centre created to showcase a complete, real-world clinic website and appointment management workflow. All centre details, service catalogues, and pricing can be customised live through the Admin Console.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-16">
        <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#DCE6F2] bg-[#EBF2FA] min-h-[320px]">
          <SafeImage
            src={GENERATED_IMAGES.clinicReception}
            alt="GOOD SCAN IMAGING patient reception lounge"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-5 bg-white border border-[#DCE6F2] rounded-xl p-8 flex flex-col justify-center space-y-5">
          <h2 className="font-display font-bold text-xl text-[#102C54]">
            Our Clinical Workflow Philosophy
          </h2>
          <p className="text-sm text-[#4A5568] leading-relaxed">
            Diagnostic appointments can often feel stressful for patients and families. Our digital experience focuses on making test selection, preparation guidance, and slot requests calm, structured, and transparent.
          </p>
          <p className="text-sm text-[#718096] leading-relaxed">
            Note: As a demonstration clinic profile, we intentionally avoid fabricated accreditations, unverified statistics, or fictional doctor credentials. When onboarding a real diagnostic centre, verified credentials and facility details are configured directly in Business Settings.
          </p>
          <div className="pt-2">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Book an Appointment
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
          <Building2 className="w-6 h-6 text-[#1677D2] mb-3" />
          <h3 className="font-display font-bold text-base text-[#102C54] mb-2">
            Dedicated Imaging &amp; Lab Wings
          </h3>
          <p className="text-sm text-[#718096] leading-relaxed">
            Organised across six core departments: MRI Scan, CT Scan, Ultrasound, Digital X-Ray, Pathology, and Cardiac Diagnostics.
          </p>
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
          <CalendarCheck className="w-6 h-6 text-[#1677D2] mb-3" />
          <h3 className="font-display font-bold text-base text-[#102C54] mb-2">
            End-to-End Booking Transparency
          </h3>
          <p className="text-sm text-[#718096] leading-relaxed">
            Every online booking receives a unique reference ID, preserves the indicative price at booking time, and stays trackable inside the Customer Portal.
          </p>
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-6">
          <ShieldCheck className="w-6 h-6 text-[#1677D2] mb-3" />
          <h3 className="font-display font-bold text-base text-[#102C54] mb-2">
            Privacy-First Data Practices
          </h3>
          <p className="text-sm text-[#718096] leading-relaxed">
            We collect only essential appointment scheduling details and protect customer records with role-based Firebase security controls.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#DCE6F2] rounded-xl p-8">
        <h2 className="font-display font-bold text-xl text-[#102C54] mb-4">
          Configured Branches (Demo)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {settings.branches.map((branch, idx) => (
            <div key={idx} className="p-4 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg">
              <p className="font-display font-semibold text-sm text-[#102C54]">{branch}</p>
              <p className="text-xs text-[#718096] mt-1">{settings.openingHours}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
