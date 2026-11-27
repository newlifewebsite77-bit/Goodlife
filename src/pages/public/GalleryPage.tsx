import React, { useMemo, useState } from 'react';
import { Play, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { GALLERY_CATEGORIES } from '../../config/businessConfig';
import type { GalleryCategory, GalleryItem } from '../../types';
import { SafeImage } from '../../components/SafeImage';

export const GalleryPage: React.FC = () => {
  const { gallery } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory | 'All'>('All');
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((item) => item.category === selectedCategory);
  }, [gallery, selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="max-w-3xl mb-8">
        <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
          Clinic &amp; Equipment Gallery
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#102C54] tracking-tight mb-3">
          Diagnostic Infrastructure &amp; Patient Spaces
        </h1>
        <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed">
          Explore our diagnostic bays, automated laboratory workspaces, and reception areas. Default demo visuals are clearly labelled as illustrative images and can be replaced anytime from Admin Gallery Management.
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Gallery categories"
        className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#DCE6F2] rounded-lg mb-8"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'All'}
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            selectedCategory === 'All'
              ? 'bg-[#102C54] text-white'
              : 'text-[#4A5568] hover:text-[#102C54] hover:bg-[#F4F8FC]'
          }`}
        >
          All Media ({gallery.length})
        </button>
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-[#102C54] text-white'
                : 'text-[#4A5568] hover:text-[#102C54] hover:bg-[#F4F8FC]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-12 text-center">
          <p className="font-display font-semibold text-base text-[#102C54] mb-2">
            No media items in {selectedCategory}
          </p>
          <p className="text-sm text-[#718096]">
            Administrators can upload or link photos and videos for this category in the Admin Gallery Manager.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveItem(item)}
              className="text-left group bg-white border border-[#DCE6F2] rounded-xl overflow-hidden flex flex-col hover:border-[#1677D2]/50 transition-colors focus-visible:outline-2"
            >
              <div className="relative aspect-[4/3] w-full bg-[#EBF2FA] overflow-hidden">
                {item.mediaType === 'video' ? (
                  <div className="w-full h-full bg-[#102C54] flex flex-col items-center justify-center text-white p-6">
                    <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Play className="w-6 h-6 text-white fill-white" />
                    </div>
                    <span className="text-xs font-medium text-slate-200">Click to play video</span>
                  </div>
                ) : (
                  <SafeImage
                    src={item.mediaUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#718096] mb-1">
                  {item.category}
                  {item.isIllustrativeDemo ? ' · Illustrative Image' : ''}
                </p>
                <h2 className="font-display font-bold text-base text-[#102C54] mb-1.5">
                  {item.title}
                </h2>
                <p className="text-xs text-[#4A5568] leading-relaxed line-clamp-2">
                  {item.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-[#0A1D3A]/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
        >
          <div className="bg-white rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2EAF4]">
              <div>
                <h3 className="font-display font-bold text-base text-[#102C54]">
                  {activeItem.title}
                </h3>
                <p className="text-xs text-[#718096]">
                  {activeItem.category}
                  {activeItem.isIllustrativeDemo ? ' · Illustrative Demo Visual' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close media lightbox"
                className="p-2 text-[#718096] hover:text-[#102C54] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#0F172A] flex items-center justify-center max-h-[70vh] overflow-hidden">
              {activeItem.mediaType === 'video' ? (
                <video
                  src={activeItem.mediaUrl}
                  controls
                  autoPlay
                  className="max-h-[70vh] w-full"
                />
              ) : (
                <SafeImage
                  src={activeItem.mediaUrl}
                  alt={activeItem.title}
                  className="max-h-[70vh] w-auto object-contain"
                />
              )}
            </div>
            {activeItem.caption && (
              <div className="px-5 py-4 text-sm text-[#4A5568] bg-white">
                {activeItem.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
