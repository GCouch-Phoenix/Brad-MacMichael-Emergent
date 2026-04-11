import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Save, Plus, Trash2, Image as ImageIcon, CheckCircle, FolderOpen } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const quillModules = { toolbar: [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link'], ['clean']] };

const PAGES = [
  { key: 'home', label: 'Home', required: true },
  { key: 'about', label: 'About Brad', required: false },
  { key: 'blog', label: 'Blog', required: false },
  { key: 'events', label: 'Events', required: false },
  { key: 'resources', label: 'Resources', required: false },
  { key: 'photos', label: 'Photos', required: false },
  { key: 'contact', label: 'Contact Brad', required: false },
];

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    hero_images: [], page_heroes: {}, about_content: '', about_image_url: '', events_intro: '', resources_intro: '', contact_text: '', contact_image_url: '', contact_phone: ''
  });
  const [saving, setSaving] = useState(false);
  const [newHeroUrl, setNewHeroUrl] = useState('');
  const [newHeroTitle, setNewHeroTitle] = useState('');
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [showWelcomePhotoPicker, setShowWelcomePhotoPicker] = useState(false);
  const [repoPhotos, setRepoPhotos] = useState([]);

  useEffect(() => {
    axios.get(`${API}/settings`, { withCredentials: true }).then(r => {
      if (r.data && Object.keys(r.data).length) setSettings(prev => ({ ...prev, ...r.data }));
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant, runs once on mount

  const loadRepoPhotos = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true }).then(r => setRepoPhotos(r.data.photos || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, settings, { withCredentials: true });
      toast.success('Settings saved');
    } catch { toast.error('Failed to save settings'); }
    finally { setSaving(false); }
  };

  // Hero image pool management
  const addHeroImage = () => {
    if (!newHeroUrl.trim()) return;
    const newId = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
    setSettings(prev => ({
      ...prev,
      hero_images: [...(prev.hero_images || []), { id: newId, url: newHeroUrl.trim(), title: newHeroTitle.trim() || 'Untitled' }]
    }));
    setNewHeroUrl('');
    setNewHeroTitle('');
  };

  const addHeroFromRepo = (photo) => {
    const photoUrl = `${API}/photos/${photo.id}/file`;
    const alreadyExists = (settings.hero_images || []).some(h => h.url === photoUrl);
    if (alreadyExists) {
      toast.info('This photo is already in your hero library.');
      setShowPhotoPicker(false);
      return;
    }
    const newId = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
    setSettings(prev => ({
      ...prev,
      hero_images: [...(prev.hero_images || []), { id: newId, url: photoUrl, title: photo.title || photo.original_filename || 'Uploaded Photo' }]
    }));
    toast.success(`"${photo.title || photo.original_filename}" added to hero library.`);
    setShowPhotoPicker(false);
  };

  const openPhotoPicker = () => {
    loadRepoPhotos();
    setShowPhotoPicker(true);
  };

  const removeHeroImage = (id) => {
    const assignedPages = PAGES.filter(p => (settings.page_heroes || {})[p.key] === id).map(p => p.label);
    if (assignedPages.length > 0) {
      toast.error(`This image is assigned to: ${assignedPages.join(', ')}. Unassign it first.`);
      return;
    }
    setSettings(prev => ({
      ...prev,
      hero_images: (prev.hero_images || []).filter(img => img.id !== id)
    }));
  };

  const updateHeroTitle = (id, title) => {
    setSettings(prev => ({
      ...prev,
      hero_images: (prev.hero_images || []).map(img => img.id === id ? { ...img, title } : img)
    }));
  };

  // Page assignment management
  const assignHeroToPage = (pageKey, heroId) => {
    setSettings(prev => ({
      ...prev,
      page_heroes: { ...(prev.page_heroes || {}), [pageKey]: heroId === 'none' ? null : heroId }
    }));
  };

  const getAssignedPages = (heroId) => {
    return PAGES.filter(p => (settings.page_heroes || {})[p.key] === heroId).map(p => p.label);
  };

  const heroImages = settings.hero_images || [];
  const pageHeroes = settings.page_heroes || {};

  return (
    <div data-testid="admin-settings">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Site Settings</h1>
        <Button data-testid="save-settings-btn" onClick={handleSave} disabled={saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Save size={18} className="mr-2" /> {saving ? 'Saving...' : 'Save All'}
        </Button>
      </div>

      <Tabs defaultValue="welcome">
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="welcome" className="font-body">Welcome Widget</TabsTrigger>
          <TabsTrigger value="hero" className="font-body">Hero Images</TabsTrigger>
          <TabsTrigger value="about" className="font-body">About Page</TabsTrigger>
          <TabsTrigger value="events" className="font-body">Events Page</TabsTrigger>
          <TabsTrigger value="resources" className="font-body">Resources Page</TabsTrigger>
          <TabsTrigger value="contact" className="font-body">Contact Page</TabsTrigger>
        </TabsList>

        {/* Welcome Widget */}
        <TabsContent value="welcome">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-5">
            <div>
              <h3 className="font-body text-sm font-semibold text-brand-text mb-1">Homepage Welcome Widget</h3>
              <p className="font-body text-xs text-brand-text-muted mb-4">This section appears between the hero image and Upcoming Events on the homepage.</p>
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Heading</label>
              <Input data-testid="welcome-heading-input" value={settings.welcome_heading || ''} onChange={e => setSettings({ ...settings, welcome_heading: e.target.value })} placeholder="Welcome to Geneva" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Content</label>
              <ReactQuill theme="snow" value={settings.welcome_content || ''} onChange={val => setSettings({ ...settings, welcome_content: val })} modules={quillModules} placeholder="Write your welcome message..." />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-2 block">Image</label>
              <div className="flex gap-3 items-start">
                {settings.welcome_image_url && (
                  <img src={settings.welcome_image_url} alt="Welcome preview" className="w-32 h-24 object-cover rounded-xl border border-brand-border" />
                )}
                <div className="flex-1 space-y-2">
                  <Input data-testid="welcome-image-input" value={settings.welcome_image_url || ''} onChange={e => setSettings({ ...settings, welcome_image_url: e.target.value })} placeholder="Paste image URL or photo repository URL..." />
                  <Button variant="outline" onClick={() => { loadRepoPhotos(); setShowWelcomePhotoPicker(true); }} className="font-body text-xs border-brand-purple/40 text-brand-purple hover:bg-brand-purple/5 rounded-full" data-testid="welcome-choose-photo-btn">
                    <FolderOpen size={14} className="mr-1" /> Choose from Photo Repository
                  </Button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Button Text</label>
                <Input data-testid="welcome-btn-text-input" value={settings.welcome_button_text || ''} onChange={e => setSettings({ ...settings, welcome_button_text: e.target.value })} placeholder="Learn More About Brad" />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Button Link</label>
                <Input data-testid="welcome-btn-link-input" value={settings.welcome_button_link || ''} onChange={e => setSettings({ ...settings, welcome_button_link: e.target.value })} placeholder="/about" />
                <p className="font-body text-xs text-brand-text-muted mt-1">Use relative paths like /about, /blog, /events, or full URLs</p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Hero Images */}
        <TabsContent value="hero">
          <div className="space-y-8">
            {/* Hero Image Library — Add & Manage */}
            <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-body text-sm font-semibold text-brand-text">Hero Image Library</h3>
                  <p className="font-body text-xs text-brand-text-muted">Add images here, then assign them to pages below.</p>
                </div>
              </div>

              {/* Add new image — two methods */}
              <div className="mb-6 p-5 rounded-xl bg-brand-white border-2 border-dashed border-brand-purple/30 space-y-4">
                <p className="font-body text-xs font-medium text-brand-text-muted uppercase tracking-wider">Add a Hero Image</p>

                {/* Method 1: Choose from uploaded photos */}
                <div className="flex items-center gap-3">
                  <Button onClick={openPhotoPicker} variant="outline" className="font-body border-brand-purple/40 text-brand-purple hover:bg-brand-purple/5 rounded-full" data-testid="choose-from-photos-btn">
                    <FolderOpen size={16} className="mr-2" /> Choose from Photo Repository
                  </Button>
                  <span className="font-body text-xs text-brand-text-muted">Select a photo you've already uploaded</span>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-brand-border" />
                  <span className="font-body text-xs text-brand-text-muted">or add by URL</span>
                  <div className="flex-1 h-px bg-brand-border" />
                </div>

                {/* Method 2: Paste URL */}
                <div className="flex gap-2">
                  <Input value={newHeroTitle} onChange={e => setNewHeroTitle(e.target.value)} placeholder="Image title" className="w-48 font-body" />
                  <Input value={newHeroUrl} onChange={e => setNewHeroUrl(e.target.value)} placeholder="Paste image URL..." className="flex-1 font-body" />
                  <Button onClick={addHeroImage} className="bg-brand-purple hover:bg-brand-purple-dark text-white font-body shrink-0 rounded-full" data-testid="add-hero-image-btn"><Plus size={16} className="mr-1" /> Add URL</Button>
                </div>
              </div>

              {/* Image grid */}
              {heroImages.length === 0 ? (
                <p className="text-center font-body text-sm text-brand-text-muted py-8">No hero images yet. Add one above to get started.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {heroImages.map(img => {
                    const assignedPages = getAssignedPages(img.id);
                    return (
                      <div key={img.id} data-testid={`hero-image-${img.id}`} className="rounded-xl border border-brand-border overflow-hidden group">
                        <div className="aspect-video relative">
                          <img src={img.url} alt={img.title} className="w-full h-full object-cover" />
                          {assignedPages.length > 0 && (
                            <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                              {assignedPages.map(p => (
                                <span key={p} className="bg-brand-purple/90 text-white text-[10px] font-body px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <CheckCircle size={10} />{p}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <Input
                            value={img.title || ''}
                            onChange={e => updateHeroTitle(img.id, e.target.value)}
                            className="font-body text-xs mb-2 h-8"
                            placeholder="Image title"
                          />
                          <div className="flex items-center justify-end">
                            <Button variant="ghost" size="sm" onClick={() => removeHeroImage(img.id)} className="text-red-500 hover:text-red-600 p-1 h-auto" data-testid={`remove-hero-${img.id}`}>
                              <Trash2 size={14} className="mr-1" /><span className="text-xs">Remove</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Page Assignments */}
            <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)]">
              <h3 className="font-body text-sm font-semibold text-brand-text mb-1">Assign to Pages</h3>
              <p className="font-body text-xs text-brand-text-muted mb-5">Choose which hero image appears on each page. Home is required; all others are optional.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PAGES.map(page => {
                  const assignedHero = heroImages.find(h => h.id === pageHeroes[page.key]);
                  return (
                    <div key={page.key} data-testid={`page-hero-${page.key}`} className="flex items-center gap-3 p-3 rounded-xl border border-brand-border hover:border-brand-purple/30 transition-colors">
                      <div className="w-14 h-10 rounded-lg overflow-hidden bg-brand-gray/30 shrink-0">
                        {assignedHero ? (
                          <img src={assignedHero.url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><ImageIcon size={14} className="text-brand-text-muted/40" /></div>
                        )}
                      </div>
                      <div className="w-24 shrink-0">
                        <span className="font-body text-sm font-medium text-brand-text">{page.label}</span>
                        {page.required && <span className="font-body text-xs text-red-500 ml-1">*</span>}
                      </div>
                      <div className="flex-1">
                        <Select value={pageHeroes[page.key] || 'none'} onValueChange={(val) => assignHeroToPage(page.key, val)}>
                          <SelectTrigger className="font-body text-sm h-9">
                            <SelectValue placeholder="No hero image" />
                          </SelectTrigger>
                          <SelectContent>
                            {!page.required && <SelectItem value="none" className="font-body text-sm">None</SelectItem>}
                            {heroImages.map(img => (
                              <SelectItem key={img.id} value={img.id} className="font-body text-sm">{img.title || 'Untitled'}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* About Page */}
        <TabsContent value="about">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">About Content</label>
              <ReactQuill theme="snow" value={settings.about_content || ''} onChange={val => setSettings({ ...settings, about_content: val })} modules={quillModules} />
            </div>
          </div>
        </TabsContent>

        {/* Events Page */}
        <TabsContent value="events">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Events Intro Text</label>
              <ReactQuill theme="snow" value={settings.events_intro || ''} onChange={val => setSettings({ ...settings, events_intro: val })} modules={quillModules} />
            </div>
          </div>
        </TabsContent>

        {/* Resources Page */}
        <TabsContent value="resources">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Resources Intro Text</label>
              <ReactQuill theme="snow" value={settings.resources_intro || ''} onChange={val => setSettings({ ...settings, resources_intro: val })} modules={quillModules} />
            </div>
          </div>
        </TabsContent>

        {/* Contact Page */}
        <TabsContent value="contact">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Phone Number</label>
              <Input value={settings.contact_phone || ''} onChange={e => setSettings({ ...settings, contact_phone: e.target.value })} placeholder="(440) 555-0000" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Contact Page Text</label>
              <ReactQuill theme="snow" value={settings.contact_text || ''} onChange={val => setSettings({ ...settings, contact_text: val })} modules={quillModules} />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Photo Repository Picker Dialog */}
      <Dialog open={showPhotoPicker} onOpenChange={setShowPhotoPicker}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Choose from Photo Repository</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Select an uploaded photo to add as a hero image.</DialogDescription>
          </DialogHeader>
          {repoPhotos.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
              <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
              <p className="font-body text-xs text-brand-text-muted mt-1">Go to Photos in the sidebar to upload images first.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {repoPhotos.map(photo => {
                const photoUrl = `${API}/photos/${photo.id}/file`;
                const alreadyInLibrary = (settings.hero_images || []).some(h => h.url === photoUrl);
                return (
                  <button
                    key={photo.id}
                    onClick={() => !alreadyInLibrary && addHeroFromRepo(photo)}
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

      {/* Welcome Widget Photo Picker */}
      <Dialog open={showWelcomePhotoPicker} onOpenChange={setShowWelcomePhotoPicker}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">Choose Welcome Image</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Select a photo for the welcome widget.</DialogDescription>
          </DialogHeader>
          {repoPhotos.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon size={40} className="mx-auto text-brand-text-muted/30 mb-3" />
              <p className="font-body text-sm text-brand-text-muted">No photos uploaded yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {repoPhotos.map(photo => (
                <button
                  key={photo.id}
                  onClick={() => {
                    setSettings(prev => ({ ...prev, welcome_image_url: `${API}/photos/${photo.id}/file` }));
                    setShowWelcomePhotoPicker(false);
                  }}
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
    </div>
  );
}
