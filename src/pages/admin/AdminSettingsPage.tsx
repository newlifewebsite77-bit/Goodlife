import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Upload, CheckCircle2, Info, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { DEFAULT_BUSINESS_SETTINGS } from '../../config/businessConfig';
import { logAdminActivity, saveBusinessSettings } from '../../services/settingsService';
import { uploadMediaToStorage } from '../../services/galleryService';
import { setOrUpdateCurrentAdminPassword } from '../../services/authService';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { BusinessSettings } from '../../types';

const ALL_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const AdminSettingsPage: React.FC = () => {
  const { settings, user } = useApp();
  const [form, setForm] = useState<BusinessSettings>(settings);
  const [timeSlotsText, setTimeSlotsText] = useState(settings.timeSlots.join('\n'));
  const [branchesText, setBranchesText] = useState(settings.branches.join('\n'));
  const [trustStripText, setTrustStripText] = useState(settings.trustStripItems.join('\n'));
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
    setTimeSlotsText(settings.timeSlots.join('\n'));
    setBranchesText(settings.branches.join('\n'));
    setTrustStripText(settings.trustStripItems.join('\n'));
  }, [settings]);

  const toggleDay = (day: string) => {
    setForm((prev) => {
      const exists = prev.availableDays.includes(day);
      return {
        ...prev,
        availableDays: exists
          ? prev.availableDays.filter((d) => d !== day)
          : [...prev.availableDays, day],
      };
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const url = await uploadMediaToStorage(file, 'branding');
      setForm((prev) => ({ ...prev, logoUrl: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed. Paste a logo URL instead.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const parsedSlots = timeSlotsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedBranches = branchesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedTrust = trustStripText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const updatedSettings: BusinessSettings = {
        ...form,
        timeSlots: parsedSlots.length > 0 ? parsedSlots : DEFAULT_BUSINESS_SETTINGS.timeSlots,
        branches: parsedBranches.length > 0 ? parsedBranches : DEFAULT_BUSINESS_SETTINGS.branches,
        trustStripItems:
          parsedTrust.length > 0 ? parsedTrust : DEFAULT_BUSINESS_SETTINGS.trustStripItems,
      };

      await saveBusinessSettings(updatedSettings);
      await logAdminActivity({
        action: 'Updated Business Settings',
        targetType: 'settings',
        targetId: 'main',
        details: `Updated clinic profile, contact details, WhatsApp templates, and scheduling slots for ${updatedSettings.businessName}.`,
      });
      setNotice('Business settings have been saved to Firestore and applied live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveBusinessSettings(DEFAULT_BUSINESS_SETTINGS);
      await logAdminActivity({
        action: 'Reset Business Settings to Demo Defaults',
        targetType: 'settings',
        targetId: 'main',
        details: 'Restored default GOOD SCAN IMAGING demo settings.',
      });
      setNotice('Business settings restored to demo defaults.');
      setResetConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordNotice(null);
    setPasswordError(null);
    try {
      const action = await setOrUpdateCurrentAdminPassword(newAdminPassword);
      setNewAdminPassword('');
      setShowAdminPassword(false);
      setPasswordNotice(
        action === 'linked'
          ? 'Email & password sign-in is now linked to your admin account. You can sign in using either Google or your email & password.'
          : 'Your admin password has been updated in Firebase Authentication.'
      );
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : 'Unable to save admin password.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const hasPasswordLinked = Boolean(
    user?.providerData.some((provider) => provider.providerId === 'password')
  );

  return (
    <div className="space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102C54]">
            Business &amp; Integration Settings
          </h1>
          <p className="text-sm text-[#718096] mt-1">
            All sample contact details, opening hours, Google Maps coordinates, and WhatsApp templates are editable here.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#4A5568] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Brand Identity */}
      <section className="bg-white border border-[#E2EAF4] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#102C54] pb-2 border-b border-[#EEF3F9]">
          Brand Identity &amp; Logo
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Business Name
            </label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Tagline
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Replaceable Logo Image URL (Leave blank to use clean GOOD SCAN IMAGING brand mark)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://example.com/logo.png"
                className="flex-1 px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Primary Brand Color
            </label>
            <input
              type="text"
              value={form.primaryColor}
              onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Accent Color
            </label>
            <input
              type="text"
              value={form.accentColor}
              onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* Contact, Hours & Google Maps */}
      <section className="bg-white border border-[#E2EAF4] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#102C54] pb-2 border-b border-[#EEF3F9]">
          Contact Details, Opening Hours &amp; Google Maps
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Display Phone Number
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Display Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Centre Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Opening Hours
            </label>
            <input
              type="text"
              value={form.openingHours}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Map Latitude
            </label>
            <input
              type="number"
              step="0.0001"
              value={form.mapLat}
              onChange={(e) => setForm({ ...form, mapLat: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Map Longitude
            </label>
            <input
              type="number"
              step="0.0001"
              value={form.mapLng}
              onChange={(e) => setForm({ ...form, mapLng: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Google Maps Directions URL
            </label>
            <input
              type="url"
              value={form.googleMapsUrl}
              onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Google Review Link
            </label>
            <input
              type="url"
              value={form.googleReviewUrl}
              onChange={(e) => setForm({ ...form, googleReviewUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* WhatsApp Integration */}
      <section className="bg-white border border-[#E2EAF4] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#102C54] pb-2 border-b border-[#EEF3F9]">
          WhatsApp Click-to-Chat &amp; Notification Templates
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Country Code (digits)
            </label>
            <input
              type="text"
              value={form.whatsappCountryCode}
              onChange={(e) => setForm({ ...form, whatsappCountryCode: e.target.value })}
              placeholder="91"
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Clinic WhatsApp Number (digits only)
            </label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="9800000000"
              className="w-full px-3 py-2 text-sm font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Customer Booking Request Template
            </label>
            <textarea
              rows={6}
              value={form.whatsappBookingTemplate}
              onChange={(e) =>
                setForm({ ...form, whatsappBookingTemplate: e.target.value })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Admin Confirmation / Status Update Template
            </label>
            <textarea
              rows={6}
              value={form.whatsappConfirmationTemplate}
              onChange={(e) =>
                setForm({ ...form, whatsappConfirmationTemplate: e.target.value })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>

        <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg p-4 flex items-start gap-3 text-xs text-[#4A5568]">
          <Info className="w-4 h-4 text-[#1677D2] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#102C54]">
              Optional WhatsApp Business Cloud API Notice
            </p>
            <p className="mt-1 leading-relaxed">
              Click-to-Chat links work immediately with placeholders{' '}
              <code>[BUSINESS_NAME]</code>, <code>[BOOKING_ID]</code>, <code>[NAME]</code>,{' '}
              <code>[PHONE]</code>, <code>[TEST_NAME]</code>, <code>[DATE]</code>,{' '}
              <code>[TIME]</code>, <code>[STATUS]</code>. Automated server-side WhatsApp Cloud API delivery requires configuring Meta Graph API credentials securely in server-side Cloud Functions environment secrets (never in frontend code).
            </p>
          </div>
        </div>
      </section>

      {/* Scheduling, Branches & Trust Strip */}
      <section className="bg-white border border-[#E2EAF4] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#102C54] pb-2 border-b border-[#EEF3F9]">
          Appointment Scheduling, Branches &amp; Homepage Content
        </h2>

        <div>
          <label className="block text-xs font-semibold text-[#102C54] mb-2">
            Available Booking Days
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_WEEKDAYS.map((day) => {
              const active = form.availableDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#102C54] text-white border-[#102C54]'
                      : 'bg-[#F4F8FC] text-[#4A5568] border-[#DCE6F2]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Time Slots (one per line)
            </label>
            <textarea
              rows={6}
              value={timeSlotsText}
              onChange={(e) => setTimeSlotsText(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Branches (one per line)
            </label>
            <textarea
              rows={6}
              value={branchesText}
              onChange={(e) => setBranchesText(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Hero Trust Strip Highlights (one per line)
            </label>
            <textarea
              rows={6}
              value={trustStripText}
              onChange={(e) => setTrustStripText(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Facebook URL
            </label>
            <input
              type="url"
              value={form.socialLinks.facebook}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, facebook: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              Instagram URL
            </label>
            <input
              type="url"
              value={form.socialLinks.instagram}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, instagram: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={form.socialLinks.linkedin}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, linkedin: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102C54] mb-1">
              YouTube URL
            </label>
            <input
              type="url"
              value={form.socialLinks.youtube}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, youtube: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
            />
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Restore Demo Default Settings?"
        description="This will overwrite your customized clinic details, contact info, and WhatsApp templates in Firestore with the original GOOD SCAN IMAGING demo defaults."
        confirmLabel="Restore Defaults"
        destructive
        loading={saving}
        onConfirm={handleResetDefaults}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </form>

    {/* Admin Account Email & Password Login Setup */}
    <section className="bg-white border border-[#E2EAF4] rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 pb-2 border-b border-[#EEF3F9]">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#1677D2]" />
          <h2 className="font-display text-base font-bold text-[#102C54]">
            Admin Email &amp; Password Sign-In
          </h2>
        </div>
        <span className="text-xs font-medium text-[#4A5568]">
          {hasPasswordLinked ? 'Password linked' : 'Google-only (no password linked yet)'}
        </span>
      </div>

      <p className="text-xs text-[#718096] leading-relaxed">
        Signed in as <strong className="text-[#102C54]">{user?.email}</strong>. Set or update your Firebase Authentication password here so you can log in with either Google or Email &amp; Password.
      </p>

      {passwordNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{passwordNotice}</span>
        </div>
      )}

      {passwordError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs">
          {passwordError}
        </div>
      )}

      <form onSubmit={handleUpdateAdminPassword} className="flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label htmlFor="settings-admin-password" className="block text-xs font-semibold text-[#102C54] mb-1">
            {hasPasswordLinked ? 'New Admin Password' : 'Set Admin Password'}
          </label>
          <div className="relative">
            <input
              id="settings-admin-password"
              type={showAdminPassword ? 'text' : 'password'}
              minLength={6}
              required
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              placeholder="Enter password (minimum 6 characters)"
              className="w-full px-3 pr-10 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:bg-white focus:border-[#1677D2] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowAdminPassword((prev) => !prev)}
              aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#718096] hover:text-[#102C54]"
            >
              {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPassword}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#102C54] hover:bg-[#0A1D3A] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {savingPassword
            ? 'Saving...'
            : hasPasswordLinked
            ? 'Update Admin Password'
            : 'Activate Password Login'}
        </button>
      </form>
    </section>
    </div>
  );
};
