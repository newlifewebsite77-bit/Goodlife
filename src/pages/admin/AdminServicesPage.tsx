import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Database,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  GENERATED_IMAGES,
  PRICE_DISCLAIMER,
  SERVICE_CATEGORIES,
} from '../../config/businessConfig';
import {
  createDiagnosticService,
  deleteDiagnosticService,
  seedDefaultServicesToFirestore,
  updateDiagnosticService,
} from '../../services/serviceService';
import { uploadMediaToStorage } from '../../services/galleryService';
import { logAdminActivity } from '../../services/settingsService';
import { formatINR } from '../../utils/bookingLogic';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { DiagnosticService, ServiceCategory } from '../../types';

const EMPTY_FORM: Omit<DiagnosticService, 'id'> = {
  name: '',
  category: 'MRI Scan',
  description: '',
  price: 1500,
  imageUrl: GENERATED_IMAGES.heroMri,
  estimatedDuration: '20 – 30 minutes',
  preparationInfo: 'Carry your physician referral and any prior diagnostic reports.',
  homeCollectionEligible: false,
  featured: false,
  active: true,
};

export const AdminServicesPage: React.FC = () => {
  const { services, servicesFromFirestore } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<DiagnosticService | null>(null);
  const [form, setForm] = useState<Omit<DiagnosticService, 'id'>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DiagnosticService | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      if (categoryFilter !== 'All' && svc.category !== categoryFilter) return false;
      if (
        q &&
        !(svc.name || '').toLowerCase().includes(q) &&
        !(svc.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [services, search, categoryFilter]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (svc: DiagnosticService) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      imageUrl: svc.imageUrl,
      estimatedDuration: svc.estimatedDuration,
      preparationInfo: svc.preparationInfo,
      homeCollectionEligible: svc.homeCollectionEligible,
      featured: svc.featured,
      active: svc.active,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSeedServices = async () => {
    setSeeding(true);
    setError(null);
    try {
      await seedDefaultServicesToFirestore();
      await logAdminActivity({
        action: 'Seeded 30 Default Services',
        targetType: 'service',
        targetId: 'catalogue',
        details: 'Initialized all 30 demo diagnostic tests into Firestore.',
      });
      setNotice('All 30 default diagnostic tests have been seeded to Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seed diagnostic tests.');
    } finally {
      setSeeding(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadMediaToStorage(file, 'services');
      setForm((prev) => ({ ...prev, imageUrl: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed. You can paste a direct URL instead.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (!servicesFromFirestore) {
        await seedDefaultServicesToFirestore();
      }
      if (editingService) {
        await updateDiagnosticService({ ...form, id: editingService.id });
        await logAdminActivity({
          action: 'Updated Service',
          targetType: 'service',
          targetId: editingService.id,
          details: `${form.name} — INR ${form.price} (${form.active ? 'Active' : 'Hidden'})`,
        });
        setNotice(`Updated "${form.name}".`);
      } else {
        const newId = await createDiagnosticService(form);
        await logAdminActivity({
          action: 'Created Service',
          targetType: 'service',
          targetId: newId,
          details: `${form.name} — INR ${form.price}`,
        });
        setNotice(`Added "${form.name}" to the diagnostic catalogue.`);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (svc: DiagnosticService) => {
    setError(null);
    try {
      if (!servicesFromFirestore) {
        await seedDefaultServicesToFirestore();
      }
      await updateDiagnosticService({ ...svc, active: !svc.active });
      await logAdminActivity({
        action: svc.active ? 'Disabled Service' : 'Activated Service',
        targetType: 'service',
        targetId: svc.id,
        details: svc.name,
      });
      setNotice(`"${svc.name}" is now ${svc.active ? 'hidden from public catalogue' : 'active'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update service status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      if (!servicesFromFirestore) {
        await seedDefaultServicesToFirestore();
      }
      await deleteDiagnosticService(deleteTarget.id);
      await logAdminActivity({
        action: 'Deleted Service',
        targetType: 'service',
        targetId: deleteTarget.id,
        details: deleteTarget.name,
      });
      setNotice(`Removed "${deleteTarget.name}" from catalogue.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102C54]">
            Services &amp; Indicative Demo Pricing
          </h1>
          <p className="text-sm text-[#718096] mt-1">{PRICE_DISCLAIMER}</p>
        </div>
        <div className="flex items-center gap-3">
          {!servicesFromFirestore && (
            <button
              type="button"
              onClick={handleSeedServices}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#102C54] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-[#1677D2]" />
              {seeding ? 'Seeding...' : 'Seed 30 Tests to Firestore'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Test / Service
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

      {/* Filters */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search diagnostic test name or description..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
          />
        </div>
        <select
          aria-label="Filter tests by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ServiceCategory | 'All')}
          className="px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg focus:outline-none focus:border-[#1677D2]"
        >
          <option value="All">All Categories ({services.length})</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.shortLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Services Table */}
      <div className="bg-white border border-[#E2EAF4] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FBFF] border-b border-[#E2EAF4] text-xs font-semibold text-[#718096] uppercase tracking-wider">
                <th className="py-3 px-4">Test / Service</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Indicative Demo Price</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9] text-sm">
              {filtered.map((svc) => (
                <tr key={svc.id} className="hover:bg-[#F9FCFF] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#102C54]">{svc.name}</div>
                    <div className="text-xs text-[#718096] line-clamp-1 max-w-md">
                      {svc.description}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-[#4A5568] whitespace-nowrap">
                    {svc.category}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-[#102C54] tabular-nums whitespace-nowrap">
                    {formatINR(svc.price)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#718096] whitespace-nowrap">
                    {svc.estimatedDuration}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(svc)}
                      className={`text-xs font-semibold ${
                        svc.active ? 'text-emerald-700' : 'text-[#718096]'
                      } hover:underline`}
                    >
                      {svc.active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(svc)}
                        aria-label={`Edit ${svc.name}`}
                        className="p-1.5 text-[#1677D2] hover:bg-[#EEF5FD] rounded-md transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(svc)}
                        aria-label={`Delete ${svc.name}`}
                        className="p-1.5 text-[#718096] hover:text-red-600 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C54]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE6F2] rounded-xl max-w-2xl w-full p-6 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2EAF4]">
              <h2 className="font-display text-lg font-bold text-[#102C54]">
                {editingService ? 'Edit Diagnostic Test' : 'Add New Diagnostic Test'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close service dialog"
                className="p-1 text-[#718096] hover:text-[#102C54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Test / Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ServiceCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Indicative Demo Price (INR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Estimated Duration
                  </label>
                  <input
                    type="text"
                    value={form.estimatedDuration}
                    onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
                    placeholder="e.g., 20 – 30 minutes"
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Patient Preparation Guidelines
                </label>
                <textarea
                  rows={2}
                  value={form.preparationInfo}
                  onChange={(e) => setForm({ ...form, preparationInfo: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Service Image URL (or Upload to Storage)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="flex-1 px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-sm text-[#1B293B]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="rounded border-[#DCE6F2]"
                  />
                  Active on public site
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="rounded border-[#DCE6F2]"
                  />
                  Featured on homepage
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.homeCollectionEligible}
                    onChange={(e) =>
                      setForm({ ...form, homeCollectionEligible: e.target.checked })
                    }
                    className="rounded border-[#DCE6F2]"
                  />
                  Home sample collection eligible
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2EAF4]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#4A5568]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingService ? 'Save Service' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Diagnostic Test?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" from the catalogue? Existing historical appointments will retain their booked test name and price snapshot.`
            : ''
        }
        confirmLabel="Remove Test"
        destructive
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
