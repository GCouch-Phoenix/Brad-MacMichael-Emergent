import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const quillModules = { toolbar: [[{ header: [1, 2, 3, false] }], ['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link'], ['clean']] };

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    hero_images: [], about_content: '', about_image_url: '', events_intro: '', resources_intro: '', contact_text: '', contact_image_url: '', contact_phone: ''
  });
  const [saving, setSaving] = useState(false);
  const [newHeroUrl, setNewHeroUrl] = useState('');

  useEffect(() => {
    axios.get(`${API}/settings`, { withCredentials: true }).then(r => {
      if (r.data && Object.keys(r.data).length) setSettings(prev => ({ ...prev, ...r.data }));
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/settings`, settings, { withCredentials: true });
      toast.success('Settings saved');
    } catch { toast.error('Failed to save settings'); }
    finally { setSaving(false); }
  };

  const addHeroImage = () => {
    if (!newHeroUrl.trim()) return;
    setSettings(prev => ({
      ...prev,
      hero_images: [...(prev.hero_images || []), { url: newHeroUrl, title: '', active: (prev.hero_images || []).length === 0 }]
    }));
    setNewHeroUrl('');
  };

  const removeHeroImage = (index) => {
    setSettings(prev => ({
      ...prev,
      hero_images: (prev.hero_images || []).filter((_, i) => i !== index)
    }));
  };

  const setActiveHero = (index) => {
    setSettings(prev => ({
      ...prev,
      hero_images: (prev.hero_images || []).map((img, i) => ({ ...img, active: i === index }))
    }));
  };

  return (
    <div data-testid="admin-settings">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Site Settings</h1>
        <Button data-testid="save-settings-btn" onClick={handleSave} disabled={saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Save size={18} className="mr-2" /> {saving ? 'Saving...' : 'Save All'}
        </Button>
      </div>

      <Tabs defaultValue="hero">
        <TabsList className="mb-6 flex-wrap">
          <TabsTrigger value="hero" className="font-body">Hero Images</TabsTrigger>
          <TabsTrigger value="about" className="font-body">About Page</TabsTrigger>
          <TabsTrigger value="events" className="font-body">Events Page</TabsTrigger>
          <TabsTrigger value="resources" className="font-body">Resources Page</TabsTrigger>
          <TabsTrigger value="contact" className="font-body">Contact Page</TabsTrigger>
        </TabsList>

        {/* Hero Images */}
        <TabsContent value="hero">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <h3 className="font-body text-sm font-medium text-brand-text">Hero Images</h3>
            <div className="space-y-3">
              {(settings.hero_images || []).map((img, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-xl border border-brand-border">
                  <img src={img.url} alt="" className="w-20 h-14 object-cover rounded-lg" />
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-xs text-brand-text-muted truncate">{img.url}</p>
                  </div>
                  <button
                    onClick={() => setActiveHero(i)}
                    className={`font-body text-xs px-3 py-1 rounded-full ${img.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500 hover:bg-brand-purple/10 hover:text-brand-purple'}`}
                  >
                    {img.active ? 'Active' : 'Set Active'}
                  </button>
                  <Button variant="ghost" size="sm" onClick={() => removeHeroImage(i)} className="text-red-500 p-1 h-auto"><Trash2 size={14} /></Button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={newHeroUrl} onChange={e => setNewHeroUrl(e.target.value)} placeholder="Paste image URL..." className="flex-1" />
              <Button onClick={addHeroImage} variant="outline" className="font-body"><Plus size={16} className="mr-1" /> Add</Button>
            </div>
          </div>
        </TabsContent>

        {/* About Page */}
        <TabsContent value="about">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">About Page Image URL</label>
              <Input value={settings.about_image_url || ''} onChange={e => setSettings({ ...settings, about_image_url: e.target.value })} placeholder="Image URL" />
            </div>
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
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Contact Page Image URL</label>
              <Input value={settings.contact_image_url || ''} onChange={e => setSettings({ ...settings, contact_image_url: e.target.value })} placeholder="Image URL" />
            </div>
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
    </div>
  );
}
