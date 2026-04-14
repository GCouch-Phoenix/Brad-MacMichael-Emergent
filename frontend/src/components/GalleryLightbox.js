import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent } from '../components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function GalleryLightbox({ photos, currentIndex, onClose, onNavigate }) {
  if (currentIndex < 0 || !photos?.length) return null;
  const photo = photos[currentIndex];
  if (!photo) return null;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl p-0 bg-black/95 border-0">
        <div className="relative select-none">
          <img
            src={`${API}/photos/${photo.id}/file`}
            alt={photo.alt_text || photo.title}
            className="w-full max-h-[85vh] object-contain"
          />
          {hasPrev && (
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate(currentIndex - 1); }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
              data-testid="lightbox-prev"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          {hasNext && (
            <button
              onClick={(e) => { e.stopPropagation(); onNavigate(currentIndex + 1); }}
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
              <span className="font-body text-sm text-gray-400">{currentIndex + 1} / {photos.length}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
