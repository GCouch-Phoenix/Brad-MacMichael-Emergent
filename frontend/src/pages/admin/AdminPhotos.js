import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Upload, Plus, Trash2, Image as ImageIcon, FolderOpen, Pencil } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function gallerySaveLabel(saving, editing) {
  if (saving) return 'Saving...';
  return editing ? 'Update Gallery' : 'Create Gallery';
}

export default function AdminPhotos() {
  const [photos, setPhotos] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [showGalleryForm, setShowGalleryForm] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', description: '', cutline: '', alt_text: '' });
  const [file, setFile] = useState(null);
  const [galleryForm, setGalleryForm] = useState({ title: '', date: '', description: '', photo_ids: [] });
  const [editingGallery, setEditingGallery] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [editPhotoForm, setEditPhotoForm] = useState({ title: '', description: '', cutline: '', alt_text: '' });
  const [savingPhoto, setSavingPhoto] = useState(false);

  const loadPhotos = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true }).then(r => setPhotos(r.data.photos || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const loadGalleries = useCallback(() => {
    axios.get(`${API}/galleries`, { withCredentials: true }).then(r => setGalleries(r.data.galleries || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  useEffect(() => { loadPhotos(); loadGalleries(); }, [loadPhotos, loadGalleries]);

  const handleUpload = async () => {
    if (!file) { toast.error('Please select a file'); return; }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', uploadForm.title || file.name);
      formData.append('description', uploadForm.description);
      formData.append('cutline', uploadForm.cutline);
      formData.append('alt_text', uploadForm.alt_text);
      await axios.post(`${API}/photos/upload`, formData, { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Photo uploaded');
      setShowUpload(false);
      setFile(null);
      setUploadForm({ title: '', description: '', cutline: '', alt_text: '' });
      loadPhotos();
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleDeletePhoto = async (id) => {
    if (!window.confirm('Delete this photo?')) return;
    try {
      await axios.delete(`${API}/photos/${id}`, { withCredentials: true });
      toast.success('Photo deleted');
      loadPhotos();
    } catch { toast.error('Failed to delete'); }
  };

  const openEditPhoto = (photo) => {
    setEditPhotoForm({ title: photo.title || '', description: photo.description || '', cutline: photo.cutline || '', alt_text: photo.alt_text || '' });
    setEditingPhoto(photo);
  };

  const handleSavePhotoMeta = async () => {
    if (!editingPhoto) return;
    setSavingPhoto(true);
    try {
      await axios.put(`${API}/photos/${editingPhoto.id}`, editPhotoForm, { withCredentials: true });
      toast.success('Photo metadata updated');
      setEditingPhoto(null);
      loadPhotos();
    } catch { toast.error('Failed to update'); }
    finally { setSavingPhoto(false); }
  };

  const handleSaveGallery = async () => {
    if (!galleryForm.title.trim()) { toast.error('Gallery title is required'); return; }
    setSavingGallery(true);
    try {
      if (editingGallery) {
        await axios.put(`${API}/galleries/${editingGallery}`, galleryForm, { withCredentials: true });
        toast.success('Gallery updated');
      } else {
        await axios.post(`${API}/galleries`, galleryForm, { withCredentials: true });
        toast.success('Gallery created');
      }
      setShowGalleryForm(false);
      setGalleryForm({ title: '', date: '', description: '', photo_ids: [] });
      setEditingGallery(null);
      loadGalleries();
    } catch { toast.error('Failed to save gallery'); }
    finally { setSavingGallery(false); }
  };

  const handleEditGallery = (gallery) => {
    setGalleryForm({ title: gallery.title, date: gallery.date || '', description: gallery.description || '', photo_ids: gallery.photo_ids || [] });
    setEditingGallery(gallery.id);
    setShowGalleryForm(true);
  };

  const handleDeleteGallery = async (id) => {
    if (!window.confirm('Delete this gallery?')) return;
    try {
      await axios.delete(`${API}/galleries/${id}`, { withCredentials: true });
      toast.success('Gallery deleted');
      loadGalleries();
    } catch { toast.error('Failed to delete'); }
  };

  const togglePhotoInGallery = (photoId) => {
    setGalleryForm(prev => ({
      ...prev,
      photo_ids: prev.photo_ids.includes(photoId) ? prev.photo_ids.filter(id => id !== photoId) : [...prev.photo_ids, photoId]
    }));
  };

  return (
    <div data-testid="admin-photos">
      <Toaster position="top-right" />
      <h1 className="font-heading text-3xl font-light text-brand-text mb-8">Photos & Galleries</h1>

      <Tabs defaultValue="photos">
        <TabsList className="mb-6">
          <TabsTrigger value="photos" className="font-body"><ImageIcon size={16} className="mr-2" />Photo Repository</TabsTrigger>
          <TabsTrigger value="galleries" className="font-body"><FolderOpen size={16} className="mr-2" />Galleries</TabsTrigger>
        </TabsList>

        {/* Photos Tab */}
        <TabsContent value="photos">
          <div className="flex justify-end mb-6">
            <Button data-testid="upload-photo-btn" onClick={() => setShowUpload(true)} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              <Upload size={18} className="mr-2" /> Upload Photo
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map(photo => (
              <div key={photo.id} className="rounded-xl overflow-hidden shadow-[0_2px_8px_rgb(0,0,0,0.06)] bg-white border border-brand-border">
                <div className="aspect-square overflow-hidden">
                  <img src={`${API}/photos/${photo.id}/file`} alt={photo.alt_text || photo.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="p-3">
                  <p className="font-body text-xs font-medium text-brand-text truncate mb-2">{photo.title || 'Untitled'}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditPhoto(photo)} className="flex-1 font-body text-xs h-8" data-testid={`edit-photo-${photo.id}`}>
                      <Pencil size={12} className="mr-1" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeletePhoto(photo.id)} className="font-body text-xs h-8 text-red-500 hover:text-red-600 hover:border-red-300">
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {photos.length === 0 && <p className="col-span-full text-center font-body text-brand-text-muted py-12">No photos uploaded yet.</p>}
          </div>
        </TabsContent>

        {/* Galleries Tab */}
        <TabsContent value="galleries">
          <div className="flex justify-end mb-6">
            <Button data-testid="new-gallery-btn" onClick={() => { setGalleryForm({ title: '', date: '', description: '', photo_ids: [] }); setEditingGallery(null); setShowGalleryForm(true); }} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              <Plus size={18} className="mr-2" /> New Gallery
            </Button>
          </div>
          <div className="space-y-4">
            {galleries.map(gallery => (
              <div key={gallery.id} className="bg-white rounded-xl p-5 shadow-[0_2px_8px_rgb(0,0,0,0.04)] flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-body text-sm font-medium text-brand-text">{gallery.title}</h3>
                  <p className="font-body text-xs text-brand-text-muted">{gallery.photo_ids?.length || 0} photos{gallery.date ? ` - ${gallery.date}` : ''}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => handleEditGallery(gallery)}>Edit</Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteGallery(gallery.id)} className="text-red-500"><Trash2 size={16} /></Button>
                </div>
              </div>
            ))}
            {galleries.length === 0 && <p className="text-center font-body text-brand-text-muted py-8">No galleries yet.</p>}
          </div>
        </TabsContent>
      </Tabs>

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-heading text-xl">Upload Photo</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">File *</label>
              <Input data-testid="photo-file-input" type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Title</label>
              <Input value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="Photo title" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Description</label>
              <Textarea value={uploadForm.description} onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })} placeholder="Description" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Cutline</label>
              <Input value={uploadForm.cutline} onChange={e => setUploadForm({ ...uploadForm, cutline: e.target.value })} placeholder="Photo cutline" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Alt Text</label>
              <Input value={uploadForm.alt_text} onChange={e => setUploadForm({ ...uploadForm, alt_text: e.target.value })} placeholder="Alt text for accessibility" />
            </div>
            <Button data-testid="upload-submit-btn" onClick={handleUpload} disabled={uploading} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {uploading ? 'Uploading...' : 'Upload'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gallery Form Dialog */}
      <Dialog open={showGalleryForm} onOpenChange={(open) => { if (!open) { setShowGalleryForm(false); setEditingGallery(null); } }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-heading text-xl">{editingGallery ? 'Edit Gallery' : 'New Gallery'}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Title *</label>
              <Input data-testid="gallery-title-input" value={galleryForm.title} onChange={e => setGalleryForm({ ...galleryForm, title: e.target.value })} placeholder="Gallery title" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Date</label>
              <Input type="date" value={galleryForm.date} onChange={e => setGalleryForm({ ...galleryForm, date: e.target.value })} />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Description</label>
              <Textarea value={galleryForm.description} onChange={e => setGalleryForm({ ...galleryForm, description: e.target.value })} placeholder="Gallery description" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-2 block">Select Photos ({galleryForm.photo_ids.length} selected)</label>
              <div className="grid grid-cols-4 md:grid-cols-6 gap-2 max-h-60 overflow-y-auto">
                {photos.map(photo => (
                  <button key={photo.id} onClick={() => togglePhotoInGallery(photo.id)} className={`relative rounded-lg overflow-hidden border-2 transition-all ${galleryForm.photo_ids.includes(photo.id) ? 'border-brand-purple' : 'border-transparent hover:border-brand-gray'}`}>
                    <img src={`${API}/photos/${photo.id}/file`} alt={photo.title} className="w-full aspect-square object-cover" loading="lazy" />
                    {galleryForm.photo_ids.includes(photo.id) && (
                      <div className="absolute inset-0 bg-brand-purple/30 flex items-center justify-center">
                        <div className="w-5 h-5 bg-brand-purple rounded-full flex items-center justify-center text-white text-xs">&#10003;</div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
              {photos.length === 0 && <p className="font-body text-xs text-brand-text-muted">Upload photos first to add them to a gallery.</p>}
            </div>
            <Button data-testid="save-gallery-btn" onClick={handleSaveGallery} disabled={savingGallery} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {gallerySaveLabel(savingGallery, editingGallery)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Photo Metadata Dialog */}
      <Dialog open={!!editingPhoto} onOpenChange={(open) => { if (!open) setEditingPhoto(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Edit Photo Details</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Update metadata for this photo.</DialogDescription>
          </DialogHeader>
          {editingPhoto && (
            <div className="space-y-4 mt-4">
              <div className="flex justify-center">
                <img src={`${API}/photos/${editingPhoto.id}/file`} alt={editingPhoto.title} className="max-h-40 rounded-xl object-contain" />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Title</label>
                <Input data-testid="edit-photo-title" value={editPhotoForm.title} onChange={e => setEditPhotoForm({ ...editPhotoForm, title: e.target.value })} placeholder="Photo title" />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Description</label>
                <Textarea data-testid="edit-photo-description" value={editPhotoForm.description} onChange={e => setEditPhotoForm({ ...editPhotoForm, description: e.target.value })} placeholder="Description" />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Cutline</label>
                <Input data-testid="edit-photo-cutline" value={editPhotoForm.cutline} onChange={e => setEditPhotoForm({ ...editPhotoForm, cutline: e.target.value })} placeholder="Photo cutline" />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Alt Text</label>
                <Input data-testid="edit-photo-alt" value={editPhotoForm.alt_text} onChange={e => setEditPhotoForm({ ...editPhotoForm, alt_text: e.target.value })} placeholder="Alt text for accessibility" />
              </div>
              <div className="flex gap-3 pt-2">
                <Button data-testid="save-photo-meta-btn" onClick={handleSavePhotoMeta} disabled={savingPhoto} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body px-8">
                  {savingPhoto ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button variant="outline" onClick={() => setEditingPhoto(null)} className="rounded-full font-body">Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
