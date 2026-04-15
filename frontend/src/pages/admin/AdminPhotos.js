import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Upload, Plus, Trash2, Image as ImageIcon, FolderOpen, Pencil, Tag, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function gallerySaveLabel(saving, editing) {
  if (saving) return 'Saving...';
  return editing ? 'Update Gallery' : 'Create Gallery';
}

function TagChips({ tags, allTags, onToggle }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {allTags.map(t => {
        const active = tags.includes(t.name);
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onToggle(t.name)}
            className={`font-body text-xs px-3 py-1 rounded-full transition-all ${active ? 'bg-brand-purple text-white' : 'bg-brand-gray/50 text-brand-text-muted hover:bg-brand-gray'}`}
          >
            {t.name}
          </button>
        );
      })}
      {allTags.length === 0 && <span className="font-body text-xs text-brand-text-muted">No tags created yet. Go to the Tags tab to add some.</span>}
    </div>
  );
}

export default function AdminPhotos() {
  const [photos, setPhotos] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [photoTags, setPhotoTags] = useState([]);
  const [activeTagFilter, setActiveTagFilter] = useState(null);
  const [sortBy, setSortBy] = useState('newest');
  const [showUpload, setShowUpload] = useState(false);
  const [showGalleryForm, setShowGalleryForm] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', description: '', cutline: '', alt_text: '', tags: [] });
  const [file, setFile] = useState(null);
  const [galleryForm, setGalleryForm] = useState({ title: '', date: '', description: '', photo_ids: [] });
  const [editingGallery, setEditingGallery] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [editPhotoForm, setEditPhotoForm] = useState({ title: '', description: '', cutline: '', alt_text: '', tags: [] });
  const [savingPhoto, setSavingPhoto] = useState(false);
  // Tag management
  const [newTagName, setNewTagName] = useState('');
  const [editingTag, setEditingTag] = useState(null);
  const [editTagName, setEditTagName] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  const loadPhotos = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true }).then(r => setPhotos(r.data.photos || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadGalleries = useCallback(() => {
    axios.get(`${API}/galleries`, { withCredentials: true }).then(r => setGalleries(r.data.galleries || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTags = useCallback(() => {
    axios.get(`${API}/photo-tags`, { withCredentials: true }).then(r => setPhotoTags(r.data.tags || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadPhotos(); loadGalleries(); loadTags(); }, [loadPhotos, loadGalleries, loadTags]);

  const filteredPhotos = (activeTagFilter
    ? photos.filter(p => (p.tags || []).includes(activeTagFilter))
    : photos
  ).slice().sort((a, b) => {
    if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
    return 0; // 'newest' — already sorted by created_at desc from API
  });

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
      formData.append('tags', uploadForm.tags.join(','));
      await axios.post(`${API}/photos/upload`, formData, { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Photo uploaded');
      setShowUpload(false);
      setFile(null);
      setUploadForm({ title: '', description: '', cutline: '', alt_text: '', tags: [] });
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
    setEditPhotoForm({ title: photo.title || '', description: photo.description || '', cutline: photo.cutline || '', alt_text: photo.alt_text || '', tags: photo.tags || [] });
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

  const toggleUploadTag = (tagName) => {
    setUploadForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tagName) ? prev.tags.filter(t => t !== tagName) : [...prev.tags, tagName]
    }));
  };

  const toggleEditTag = (tagName) => {
    setEditPhotoForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tagName) ? prev.tags.filter(t => t !== tagName) : [...prev.tags, tagName]
    }));
  };

  // Tag management handlers
  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    setSavingTag(true);
    try {
      await axios.post(`${API}/photo-tags`, { name: newTagName.trim() }, { withCredentials: true });
      toast.success('Tag created');
      setNewTagName('');
      loadTags();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create tag');
    } finally { setSavingTag(false); }
  };

  const handleUpdateTag = async () => {
    if (!editingTag || !editTagName.trim()) return;
    setSavingTag(true);
    try {
      await axios.put(`${API}/photo-tags/${editingTag.id}`, { name: editTagName.trim() }, { withCredentials: true });
      toast.success('Tag renamed');
      setEditingTag(null);
      setEditTagName('');
      loadTags();
      loadPhotos();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to rename tag');
    } finally { setSavingTag(false); }
  };

  const handleDeleteTag = async (tag) => {
    if (!window.confirm(`Delete tag "${tag.name}"? It will be removed from all photos.`)) return;
    try {
      await axios.delete(`${API}/photo-tags/${tag.id}`, { withCredentials: true });
      toast.success('Tag deleted');
      if (activeTagFilter === tag.name) setActiveTagFilter(null);
      loadTags();
      loadPhotos();
    } catch { toast.error('Failed to delete tag'); }
  };

  return (
    <div data-testid="admin-photos">
      <Toaster position="top-right" />
      <h1 className="font-heading text-3xl font-light text-brand-text mb-8">Photos & Galleries</h1>

      <Tabs defaultValue="photos">
        <TabsList className="mb-6">
          <TabsTrigger value="photos" className="font-body"><ImageIcon size={16} className="mr-2" />Photo Repository</TabsTrigger>
          <TabsTrigger value="galleries" className="font-body"><FolderOpen size={16} className="mr-2" />Galleries</TabsTrigger>
          <TabsTrigger value="tags" className="font-body"><Tag size={16} className="mr-2" />Tags</TabsTrigger>
        </TabsList>

        {/* Photos Tab */}
        <TabsContent value="photos">
          <div className="flex items-center justify-between mb-4 gap-4">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <span className="font-body text-xs text-brand-text-muted mr-1">Filter:</span>
              <button
                onClick={() => setActiveTagFilter(null)}
                className={`font-body text-xs px-3 py-1.5 rounded-full transition-all ${!activeTagFilter ? 'bg-brand-purple text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`}
              >
                All ({photos.length})
              </button>
              {photoTags.map(t => {
                const count = photos.filter(p => (p.tags || []).includes(t.name)).length;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTagFilter(activeTagFilter === t.name ? null : t.name)}
                    data-testid={`filter-tag-${t.name.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`font-body text-xs px-3 py-1.5 rounded-full transition-all ${activeTagFilter === t.name ? 'bg-brand-purple text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`}
                  >
                    {t.name} ({count})
                  </button>
                );
              })}
              <span className="text-brand-border mx-1">|</span>
              <span className="font-body text-xs text-brand-text-muted">Sort:</span>
              <button onClick={() => setSortBy('newest')} className={`font-body text-xs px-3 py-1.5 rounded-full transition-all ${sortBy === 'newest' ? 'bg-brand-text text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`} data-testid="sort-newest">
                Newest
              </button>
              <button onClick={() => setSortBy('title')} className={`font-body text-xs px-3 py-1.5 rounded-full transition-all ${sortBy === 'title' ? 'bg-brand-text text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`} data-testid="sort-title">
                Title A–Z
              </button>
            </div>
            <Button data-testid="upload-photo-btn" onClick={() => setShowUpload(true)} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body shrink-0">
              <Upload size={18} className="mr-2" /> Upload Photo
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredPhotos.map(photo => (
              <div key={photo.id} className="rounded-xl overflow-hidden shadow-[0_2px_8px_rgb(0,0,0,0.06)] bg-white border border-brand-border">
                <div className="aspect-square overflow-hidden">
                  <img src={`${API}/photos/${photo.id}/file`} alt={photo.alt_text || photo.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="p-3">
                  <p className="font-body text-xs font-medium text-brand-text truncate mb-1">{photo.title || 'Untitled'}</p>
                  {(photo.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {photo.tags.map(tag => (
                        <Badge key={tag} variant="secondary" className="text-[10px] bg-brand-purple/10 text-brand-purple border-0 px-1.5 py-0">{tag}</Badge>
                      ))}
                    </div>
                  )}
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
            {filteredPhotos.length === 0 && (
              <p className="col-span-full text-center font-body text-brand-text-muted py-12">
                {activeTagFilter ? `No photos tagged "${activeTagFilter}".` : 'No photos uploaded yet.'}
              </p>
            )}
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

        {/* Tags Tab */}
        <TabsContent value="tags">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)]">
            <h3 className="font-body text-sm font-semibold text-brand-text mb-1">Manage Photo Tags</h3>
            <p className="font-body text-xs text-brand-text-muted mb-5">Create, rename, or delete tags used to organize your photos.</p>

            {/* Create new tag */}
            <div className="flex gap-2 mb-6">
              <Input
                data-testid="new-tag-input"
                value={newTagName}
                onChange={e => setNewTagName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateTag()}
                placeholder="New tag name..."
                className="font-body max-w-xs"
              />
              <Button data-testid="create-tag-btn" onClick={handleCreateTag} disabled={savingTag || !newTagName.trim()} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
                <Plus size={16} className="mr-1" /> Add Tag
              </Button>
            </div>

            {/* Tag list */}
            <div className="space-y-2">
              {photoTags.map(tag => {
                const count = photos.filter(p => (p.tags || []).includes(tag.name)).length;
                const isEditing = editingTag?.id === tag.id;
                return (
                  <div key={tag.id} data-testid={`tag-row-${tag.id}`} className="flex items-center gap-3 p-3 rounded-xl border border-brand-border hover:border-brand-purple/30 transition-colors">
                    <Tag size={16} className="text-brand-purple shrink-0" />
                    {isEditing ? (
                      <div className="flex-1 flex gap-2">
                        <Input
                          value={editTagName}
                          onChange={e => setEditTagName(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleUpdateTag()}
                          className="font-body text-sm h-8 max-w-xs"
                          autoFocus
                        />
                        <Button size="sm" onClick={handleUpdateTag} disabled={savingTag} className="bg-brand-purple text-white rounded-full font-body text-xs h-8">Save</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingTag(null)} className="font-body text-xs h-8">Cancel</Button>
                      </div>
                    ) : (
                      <>
                        <span className="font-body text-sm font-medium text-brand-text flex-1">{tag.name}</span>
                        <Badge variant="outline" className="font-body text-xs">{count} photo{count !== 1 ? 's' : ''}</Badge>
                        <Button variant="ghost" size="sm" onClick={() => { setEditingTag(tag); setEditTagName(tag.name); }} className="h-8 w-8 p-0"><Pencil size={14} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteTag(tag)} className="h-8 w-8 p-0 text-red-500 hover:text-red-600"><Trash2 size={14} /></Button>
                      </>
                    )}
                  </div>
                );
              })}
              {photoTags.length === 0 && <p className="text-center font-body text-brand-text-muted py-8">No tags yet. Create your first tag above.</p>}
            </div>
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
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-2 block">Tags</label>
              <TagChips tags={uploadForm.tags} allTags={photoTags} onToggle={toggleUploadTag} />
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
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-2 block">Tags</label>
                <TagChips tags={editPhotoForm.tags} allTags={photoTags} onToggle={toggleEditTag} />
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
