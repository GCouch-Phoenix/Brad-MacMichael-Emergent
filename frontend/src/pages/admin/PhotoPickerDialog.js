import React from 'react';
import { FolderOpen, Image as ImageIcon } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { CheckCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function PhotoPickerDialog({ open, onOpenChange, photos, onSelect, title, description, heroImages }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title || 'Choose Photo'}</DialogTitle>
          <DialogDescription className="font-body text-sm text-brand-text-muted">{description || 'Select a photo.'}</DialogDescription>
        </DialogHeader>
        {photos.length === 0 ? (
          <div className="text-center py-12">
            <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
            <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
            <p className="font-body text-xs text-brand-text-muted mt-1">Go to Photos in the sidebar to upload images first.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
            {photos.map(photo => {
              const photoUrl = `/api/photos/${photo.id}/file`;
              const alreadyInLibrary = heroImages && heroImages.some(h => h.url === photoUrl || h.url?.endsWith(`/photos/${photo.id}/file`));
              return (
                <button
                  key={photo.id}
                  onClick={() => !alreadyInLibrary && onSelect(photo)}
                  disabled={alreadyInLibrary}
                  data-testid={`repo-photo-${photo.id}`}
                  className={`rounded-xl overflow-hidden border-2 transition-all text-left ${
                    alreadyInLibrary
                      ? 'border-green-300 opacity-60 cursor-not-allowed'
                      : 'border-transparent hover:border-brand-purple hover:shadow-[0_10px_30px_rgb(153,102,153,0.15)] cursor-pointer'
                  }`}
                >
                  <div className="aspect-video relative">
                    <img src={photoUrl} alt={photo.alt_text || photo.title} className="w-full h-full object-cover" loading="lazy" />
                    {alreadyInLibrary && (
                      <div className="absolute inset-0 bg-white/40 flex items-center justify-center">
                        <span className="bg-green-600 text-white text-xs font-body px-3 py-1 rounded-full flex items-center gap-1"><CheckCircle size={12} /> Already added</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 bg-white">
                    <p className="font-body text-sm font-medium text-brand-text truncate">{photo.title || photo.original_filename}</p>
                    {photo.description && <p className="font-body text-xs text-brand-text-muted truncate mt-0.5">{photo.description}</p>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WelcomeImagePicker({ photos, open, onOpenChange, onSelect }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Choose Welcome Image</DialogTitle>
          <DialogDescription className="font-body text-sm text-brand-text-muted">Select a photo for the welcome widget.</DialogDescription>
        </DialogHeader>
        {photos.length === 0 ? (
          <div className="text-center py-12">
            <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
            <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
            {photos.map(photo => (
              <button
                key={photo.id}
                onClick={() => onSelect(`/api/photos/${photo.id}/file`)}
                className="rounded-xl overflow-hidden border-2 border-transparent hover:border-brand-purple hover:shadow-[0_10px_30px_rgb(153,102,153,0.15)] transition-all text-left cursor-pointer"
              >
                <div className="aspect-video">
                  <img src={`${API}/photos/${photo.id}/file`} alt={photo.alt_text || photo.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="p-3 bg-white">
                  <p className="font-body text-sm font-medium text-brand-text truncate">{photo.title || photo.original_filename}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
