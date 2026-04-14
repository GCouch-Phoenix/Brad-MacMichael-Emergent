import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { format } from 'date-fns';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function PhotosPage() {
  const [galleries, setGalleries] = useState([]);
  const [lightboxGalleryIndex, setLightboxGalleryIndex] = useState(-1);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState(-1);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
    axios.get(`${API}/galleries`).then(async r => {
      const gals = r.data.galleries || [];
      const enriched = await Promise.all(gals.map(async g => {
        try {
          const res = await axios.get(`${API}/galleries/${g.id}`);
          return res.data;
        } catch {
          return g;
        }
      }));
      setGalleries(enriched);
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  return (
    <div data-testid="photos-page">
      {(() => { const heroUrl = getPageHeroUrl(settings, 'photos'); return heroUrl ? <HeroSection imageUrl={heroUrl} title="Photos" subtitle="Capturing moments from our community" /> : null; })()}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-12 md:py-20">
        {!getPageHeroUrl(settings, 'photos') && <h1 data-testid="photos-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight mb-4">Photos</h1>}
        {!getPageHeroUrl(settings, 'photos') && <p className="font-body text-base md:text-lg text-brand-text-muted mb-10">Capturing moments from our community</p>}

        {galleries.length === 0 && (
          <p className="text-center font-body text-brand-text-muted py-16">No photo galleries yet.</p>
        )}

        <div className="space-y-16">
          {galleries.map((gallery, gi) => (
            <div key={gallery.id} data-testid={`gallery-${gi}`}>
              <div className="flex items-end justify-between mb-6">
                <div>
                  <h2 className="font-heading text-2xl sm:text-3xl font-normal text-brand-text">{gallery.title}</h2>
                  {gallery.date && (
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar size={14} className="text-brand-text-muted" />
                      <span className="font-body text-sm text-brand-text-muted">{format(new Date(gallery.date + 'T12:00:00'), 'MMMM d, yyyy')}</span>
                    </div>
                  )}
                </div>
              </div>
              {gallery.description && (
                <p className="font-body text-sm text-brand-text-muted mb-6">{gallery.description}</p>
              )}
              <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
                {(gallery.photos || []).map((photo, pi) => (
                  <div key={photo.id} className="mb-4 break-inside-avoid">
                    <button
                      onClick={() => { setLightboxGalleryIndex(gi); setLightboxPhotoIndex(pi); }}
                      className="w-full rounded-xl overflow-hidden shadow-[0_4px_15px_rgb(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgb(153,102,153,0.15)] transition-all duration-300 group"
                    >
                      <img
                        src={`${API}/photos/${photo.id}/file`}
                        alt={photo.alt_text || photo.title}
                        className="w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    </button>
                    {photo.cutline && (
                      <p className="font-body text-xs text-brand-text-muted mt-2 px-1">{photo.cutline}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lightbox with Navigation */}
      {(() => {
        const currentGallery = galleries[lightboxGalleryIndex];
        const photos = currentGallery?.photos || [];
        const photo = photos[lightboxPhotoIndex];
        const hasPrev = lightboxPhotoIndex > 0;
        const hasNext = lightboxPhotoIndex < photos.length - 1;
        return (
          <Dialog open={lightboxPhotoIndex >= 0 && !!photo} onOpenChange={() => { setLightboxPhotoIndex(-1); setLightboxGalleryIndex(-1); }}>
            <DialogContent className="max-w-4xl p-0 bg-black/95 border-0">
              {photo && (
                <div className="relative select-none">
                  <img
                    src={`${API}/photos/${photo.id}/file`}
                    alt={photo.alt_text || photo.title}
                    className="w-full max-h-[85vh] object-contain"
                  />
                  {hasPrev && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setLightboxPhotoIndex(i => i - 1); }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
                      data-testid="lightbox-prev"
                    >
                      <ChevronLeft size={24} />
                    </button>
                  )}
                  {hasNext && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setLightboxPhotoIndex(i => i + 1); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
                      data-testid="lightbox-next"
                    >
                      <ChevronRight size={24} />
                    </button>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
                    <div className="flex items-end justify-between">
                      <div>
                        {photo.title && <p className="font-heading text-lg text-white">{photo.title}</p>}
                        {photo.cutline && <p className="font-body text-sm text-gray-300 mt-1">{photo.cutline}</p>}
                      </div>
                      <span className="font-body text-sm text-gray-400">{lightboxPhotoIndex + 1} / {photos.length}</span>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        );
      })()}
    </div>
  );
}
