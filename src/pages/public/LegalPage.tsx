import React from 'react';
import { useApp } from '../../contexts/AppContext';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-8 sm:p-10 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#1677D2] mb-2">Legal Information</p>
          <h1 className="font-display font-bold text-3xl text-[#102C54]">Privacy Policy</h1>
          <p className="text-xs text-[#718096] mt-2">
            Demonstration template for {settings.businessName}. Replace with clinic-approved legal text prior to live clinical deployment.
          </p>
        </div>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            1. Information We Collect
          </h2>
          <p>
            We collect only the information necessary to process diagnostic appointment requests and manage your customer portal: full name, mobile number, optional email, preferred diagnostic service, date, time slot, optional age/gender, and branch preference. We do not collect medical reports or prescriptions through this web form.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            2. Access Controls &amp; Storage
          </h2>
          <p>
            Appointment records and customer profiles are stored in Cloud Firestore with access restricted strictly to the authenticated record owner and authorized centre administrators.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            3. Google Maps Platform &amp; Google Workspace
          </h2>
          <p>
            This application integrates Google Maps Platform features and is subject to the{' '}
            <a
              href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1677D2] underline"
            >
              Google Maps End User Additional Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1677D2] underline"
            >
              Google Privacy Policy
            </a>
            . Optional Google Calendar and Google Sheets actions execute only after explicit user sign-in and confirmation.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            4. Contact for Privacy Enquiries
          </h2>
          <p>
            For data correction or deletion requests, please contact {settings.email} or call {settings.phone}.
          </p>
        </section>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { settings } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-8 sm:p-10 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#1677D2] mb-2">Legal Information</p>
          <h1 className="font-display font-bold text-3xl text-[#102C54]">Terms and Conditions</h1>
          <p className="text-xs text-[#718096] mt-2">
            Demonstration terms for {settings.businessName}. Confirm final clinical terms with legal counsel before production use.
          </p>
        </div>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            1. Appointment Requests &amp; Confirmation
          </h2>
          <p>
            Submitting the online booking form creates an appointment request in Pending status. Final slot confirmation, preparation instructions, and physician referral checks are verified by the diagnostic centre staff.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            2. Indicative Demo Pricing
          </h2>
          <p>
            Displayed test prices are indicative demonstration prices and may vary based on contrast usage, multi-region scans, or updated centre tariffs. Always confirm the final applicable fee with reception prior to your procedure.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            3. Medical Disclaimer
          </h2>
          <p>
            Information displayed on this website—including scan descriptions and general preparation notes—is for scheduling convenience only and does not replace advice from your referring physician or radiologist.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[#4A5568] leading-relaxed">
          <h2 className="font-display font-bold text-base text-[#102C54]">
            4. Third-Party Services
          </h2>
          <p>
            Use of interactive maps is subject to the{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1677D2] underline"
            >
              Google Maps Platform Terms of Service
            </a>
            . WhatsApp Click-to-Chat opens WhatsApp on your device; sending the prefilled message is initiated manually by you.
          </p>
        </section>
      </div>
    </div>
  );
};
