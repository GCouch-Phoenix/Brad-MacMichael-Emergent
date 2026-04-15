import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PAGES = [
  { key: 'home', label: 'Home', required: true },
  { key: 'about', label: 'About Brad', required: false },
  { key: 'blog', label: 'Blog', required: false },
  { key: 'events', label: 'Events', required: false },
  { key: 'resources', label: 'Resources', required: false },
  { key: 'photos', label: 'Photos', required: false },
  { key: 'contact', label: 'Contact Brad', required: false },
];

function generateId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export { API, PAGES };

export function useSettingsData() {
  const [settings, setSettings] = useState({
    hero_images: [], page_heroes: {}, about_content: '', about_image_url: '',
    events_intro: '', resources_intro: '', contact_text: '', contact_image_url: '', contact_phone: '',
    welcome_heading: '', welcome_content: '', welcome_image_url: '', welcome_button_text: '', welcome_button_link: ''
  });
  const [saving, setSaving] = useState(false);
  const [repoPhotos, setRepoPhotos] = useState([]);

  useEffect(() => {
    axios.get(`${API}/settings`, { withCredentials: true }).then(r => {
      if (r.data && Object.keys(r.data).length) setSettings(prev => ({ ...prev, ...r.data }));
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadRepoPhotos = useCallback(() => {
    axios.get(`${API}/photos`, { withCredentials: true }).then(r => setRepoPhotos(r.data.photos || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, settings, { withCredentials: true });
      toast.success('Settings saved');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field, value) => setSettings(prev => ({ ...prev, [field]: value }));

  // Hero image management
  const addHeroByUrl = (url, title) => {
    if (!url.trim()) return;
    setSettings(prev => ({
      ...prev,
      hero_images: [...(prev.hero_images || []), { id: generateId(), url: url.trim(), title: title.trim() || 'Untitled' }]
    }));
  };

  const addHeroFromRepo = (photo) => {
    const photoUrl = `/api/photos/${photo.id}/file`;
    if ((settings.hero_images || []).some(h => h.url === photoUrl || h.url?.endsWith(`/photos/${photo.id}/file`))) {
      toast.info('This photo is already in your hero library.');
      return false;
    }
    setSettings(prev => ({
      ...prev,
      hero_images: [...(prev.hero_images || []), { id: generateId(), url: photoUrl, title: photo.title || photo.original_filename || 'Uploaded Photo' }]
    }));
    toast.success(`"${photo.title || photo.original_filename}" added to hero library.`);
    return true;
  };

  const removeHeroImage = (id) => {
    const assignedPages = PAGES.filter(p => (settings.page_heroes || {})[p.key] === id).map(p => p.label);
    if (assignedPages.length > 0) {
      toast.error(`This image is assigned to: ${assignedPages.join(', ')}. Unassign it first.`);
      return;
    }
    setSettings(prev => ({ ...prev, hero_images: (prev.hero_images || []).filter(img => img.id !== id) }));
  };

  const updateHeroTitle = (id, title) => {
    setSettings(prev => ({ ...prev, hero_images: (prev.hero_images || []).map(img => img.id === id ? { ...img, title } : img) }));
  };

  const assignHeroToPage = (pageKey, heroId) => {
    setSettings(prev => ({ ...prev, page_heroes: { ...(prev.page_heroes || {}), [pageKey]: heroId === 'none' ? null : heroId } }));
  };

  const getAssignedPages = (heroId) => PAGES.filter(p => (settings.page_heroes || {})[p.key] === heroId).map(p => p.label);

  return {
    settings, saving, repoPhotos, loadRepoPhotos, handleSave, updateField,
    addHeroByUrl, addHeroFromRepo, removeHeroImage, updateHeroTitle, assignHeroToPage, getAssignedPages,
    heroImages: settings.hero_images || [],
    pageHeroes: settings.page_heroes || {},
  };
}
