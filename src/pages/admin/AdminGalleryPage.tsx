import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Database,
  Upload,
  Video,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { GALLERY_CATEGORIES, GENERATED_IMAGES } from '../../config/businessConfig';
import {
  createGalleryItem,
  deleteGalleryItem,
  seedDefaultGalleryToFirestore,
  updateGalleryItem,
  uploadMediaToStorage,
} from '../../services/galleryService';
import { logAdminActivity } from '../../services/settingsService';
import { SafeImage } from '../../components/SafeImage';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { GalleryCategory, GalleryItem } from '../../types';

const EMPTY_GALLERY_FORM: Omit<GalleryItem, 'id'> = {
  title: '',
  caption: '',
  category: 'Clinic Interior',
  mediaType: 'image',
  mediaUrl: GENERATED_IMAGES.clinicReception,
  isIllustrativeDemo: true,
};

export const AdminGalleryPage: React.FC = () => {
  const { gallery, galleryFromFirestore } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<GalleryCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [form, setForm] = useState<Omit<GalleryItem, 'id'>>(EMPTY_GALLERY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return gallery;
    return gallery.filter((item) => item.category === categoryFilter);
  }, [gallery, categoryFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(EMPTY_GALLERY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: GalleryItem) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      caption: item.caption,
      category: item.category,
      mediaType: item.mediaType,
      mediaUrl: item.mediaUrl,
      isIllustrativeDemo: item.isIllustrativeDemo,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSeedGallery = async () => {
    setSeeding(true);
    setError(null);
    try {
      await seedDefaultGalleryToFirestore();
      await logAdminActivity({
        action: 'Seeded Default Gallery',
        targetType: 'gallery',
        targetId: 'default-media',
        details: 'Seeded clinic gallery items into Firestore.',
      });
      setNotice('Default clinic gallery media has been initialized in Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to seed gallery items.');
    } finally {
      setSeeding(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadMediaToStorage(file, 'gallery');
      setForm((prev) => ({
        ...prev,
        mediaUrl: url,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Paste an external image or video URL instead.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2 || !form.mediaUrl.trim()) {
      setError('Title (at least 2 characters) and media URL are required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (!galleryFromFirestore) {
        await seedDefaultGalleryToFirestore();
      }
      if (editingItem) {
        await updateGalleryItem(editingItem.id, form);
        await logAdminActivity({
          action: 'Updated Gallery Item',
          targetType: 'gallery',
          targetId: editingItem.id,
          details: `${form.title} (${form.category})`,
        });
        setNotice(`Updated gallery item "${form.title}".`);
      } else {
        const newId = await createGalleryItem(form);
        await logAdminActivity({
          action: 'Added Gallery Item',
          targetType: 'gallery',
          targetId: newId,
          details: `${form.title} (${form.category})`,
        });
        setNotice(`Added "${form.title}" to clinic gallery.`);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery item.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      if (!galleryFromFirestore) {
        await seedDefaultGalleryToFirestore();
      }
      await deleteGalleryItem(deleteTarget.id);
      await logAdminActivity({
        action: 'Deleted Gallery Item',
        targetType: 'gallery',
        targetId: deleteTarget.id,
        details: deleteTarget.title,
      });
      setNotice(`Removed "${deleteTarget.title}" from gallery.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete gallery item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102C54]">
            Gallery &amp; Clinic Media Manager
          </h1>
          <p className="text-sm text-[#718096] mt-1">
            Upload or link diagnostic suite photos and facility videos across all 7 categories.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!galleryFromFirestore && (
            <button
              type="button"
              onClick={handleSeedGallery}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#102C54] bg-white border border-[#DCE6F2] hover:bg-[#F4F8FC] rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-[#1677D2]" />
              {seeding ? 'Seeding...' : 'Seed Default Gallery'}
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Media Item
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

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(['All', ...GALLERY_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              categoryFilter === cat
                ? 'bg-[#102C54] text-white border-[#102C54]'
                : 'bg-white text-[#4A5568] border-[#DCE6F2] hover:bg-[#F4F8FC]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Media Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-[#E2EAF4] rounded-xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-[#102C54] relative overflow-hidden">
              {item.mediaType === 'video' ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-white p-4 text-center">
                  <Video className="w-8 h-8 text-[#20B8CF] mb-2" />
                  <span className="text-xs text-slate-300 truncate max-w-full px-3">
                    Video Media
                  </span>
                </div>
              ) : (
                <SafeImage
                  src={item.mediaUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#1677D2]">{item.category}</div>
                <h2 className="font-display font-bold text-sm text-[#102C54] mt-0.5">
                  {item.title}
                </h2>
                <p className="text-xs text-[#718096] mt-1 line-clamp-2">{item.caption}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#EEF3F9]">
                <span className="text-[11px] text-[#718096]">
                  {item.isIllustrativeDemo ? 'Demo Media' : 'Clinic Media'}
                </span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Edit ${item.title}`}
                    className="p-1.5 text-[#1677D2] hover:bg-[#EEF5FD] rounded-md"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                    className="p-1.5 text-[#718096] hover:text-red-600 rounded-md"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C54]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE6F2] rounded-xl max-w-lg w-full p-6 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2EAF4]">
              <h2 className="font-display text-lg font-bold text-[#102C54]">
                {editingItem ? 'Edit Gallery Item' : 'Add Gallery Media'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close gallery dialog"
                className="p-1 text-[#718096] hover:text-[#102C54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as GalleryCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    {GALLERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102C54] mb-1">
                    Media Type
                  </label>
                  <select
                    value={form.mediaType}
                    onChange={(e) =>
                      setForm({ ...form, mediaType: e.target.value as 'image' | 'video' })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video URL (MP4 / Embed)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Media URL or Upload File *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={form.mediaUrl}
                    onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
                    className="flex-1 px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] border border-[#DCE6F2] rounded-lg cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102C54] mb-1">
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={form.caption}
                  onChange={(e) => setForm({ ...form, caption: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg resize-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#1B293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isIllustrativeDemo}
                  onChange={(e) =>
                    setForm({ ...form, isIllustrativeDemo: e.target.checked })
                  }
                  className="rounded border-[#DCE6F2]"
                />
                Mark as illustrative demo media
              </label>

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
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Media'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Gallery Media?"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" from the public clinic gallery?`
            : ''
        }
        confirmLabel="Delete Media"
        destructive
        loading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
