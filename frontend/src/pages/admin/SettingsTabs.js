import React, { useState } from 'react';
import { Plus, Trash2, Image as ImageIcon, CheckCircle, FolderOpen } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import RichTextEditor from '../../components/RichTextEditor';
import { PAGES } from './useSettingsData';

export function WelcomeTab({ settings, updateField, loadRepoPhotos, onOpenWelcomePhotoPicker }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-5">
      <div>
        <h3 className="font-body text-sm font-semibold text-brand-text mb-1">Homepage Welcome Widget</h3>
        <p className="font-body text-xs text-brand-text-muted mb-4">This section appears between the hero image and Upcoming Events on the homepage.</p>
      </div>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">Heading</label>
        <Input data-testid="welcome-heading-input" value={settings.welcome_heading || ''} onChange={e => updateField('welcome_heading', e.target.value)} placeholder="Welcome to Geneva" />
      </div>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">Content</label>
        <RichTextEditor value={settings.welcome_content || ''} onChange={val => updateField('welcome_content', val)} placeholder="Write your welcome message..." />
      </div>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-2 block">Image</label>
        <div className="flex gap-3 items-start">
          {settings.welcome_image_url && (
            <img src={settings.welcome_image_url} alt="Welcome preview" className="w-32 h-24 object-cover rounded-xl border border-brand-border" />
          )}
          <div className="flex-1 space-y-2">
            <Input data-testid="welcome-image-input" value={settings.welcome_image_url || ''} onChange={e => updateField('welcome_image_url', e.target.value)} placeholder="Paste image URL or photo repository URL..." />
            <Button variant="outline" onClick={() => { loadRepoPhotos(); onOpenWelcomePhotoPicker(); }} className="font-body text-xs border-brand-purple/40 text-brand-purple hover:bg-brand-purple/5 rounded-full" data-testid="welcome-choose-photo-btn">
              <FolderOpen size={14} className="mr-1" /> Choose from Photo Repository
            </Button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="font-body text-sm text-brand-text-muted mb-1 block">Button Text</label>
          <Input data-testid="welcome-btn-text-input" value={settings.welcome_button_text || ''} onChange={e => updateField('welcome_button_text', e.target.value)} placeholder="Learn More About Brad" />
        </div>
        <div>
          <label className="font-body text-sm text-brand-text-muted mb-1 block">Button Link</label>
          <Input data-testid="welcome-btn-link-input" value={settings.welcome_button_link || ''} onChange={e => updateField('welcome_button_link', e.target.value)} placeholder="/about" />
          <p className="font-body text-xs text-brand-text-muted mt-1">Use relative paths like /about, /blog, /events, or full URLs</p>
        </div>
      </div>
    </div>
  );
}

export function HeroImagesTab({ heroImages, pageHeroes, addHeroByUrl, removeHeroImage, updateHeroTitle, assignHeroToPage, getAssignedPages, onOpenPhotoPicker }) {
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const handleAdd = () => {
    addHeroByUrl(newUrl, newTitle);
    setNewUrl('');
    setNewTitle('');
  };

  return (
    <div className="space-y-8">
      {/* Hero Image Library */}
      <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-body text-sm font-semibold text-brand-text">Hero Image Library</h3>
            <p className="font-body text-xs text-brand-text-muted">Add images here, then assign them to pages below.</p>
          </div>
        </div>
        {/* Add new image */}
        <div className="mb-6 p-5 rounded-xl bg-brand-white border-2 border-dashed border-brand-purple/30 space-y-4">
          <p className="font-body text-xs font-medium text-brand-text-muted uppercase tracking-wider">Add a Hero Image</p>
          <div className="flex items-center gap-3">
            <Button onClick={onOpenPhotoPicker} variant="outline" className="font-body border-brand-purple/40 text-brand-purple hover:bg-brand-purple/5 rounded-full" data-testid="choose-from-photos-btn">
              <FolderOpen size={16} className="mr-2" /> Choose from Photo Repository
            </Button>
            <span className="font-body text-xs text-brand-text-muted">Select a photo you've already uploaded</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-brand-border" />
            <span className="font-body text-xs text-brand-text-muted">or add by URL</span>
            <div className="flex-1 h-px bg-brand-border" />
          </div>
          <div className="flex gap-2">
            <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Image title" className="w-48 font-body" />
            <Input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="Paste image URL..." className="flex-1 font-body" />
            <Button onClick={handleAdd} className="bg-brand-purple hover:bg-brand-purple-dark text-white font-body shrink-0 rounded-full" data-testid="add-hero-image-btn"><Plus size={16} className="mr-1" /> Add URL</Button>
          </div>
        </div>
        {/* Grid */}
        {heroImages.length === 0 ? (
          <p className="text-center font-body text-sm text-brand-text-muted py-8">No hero images yet. Add one above to get started.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {heroImages.map(img => {
              const assigned = getAssignedPages(img.id);
              return (
                <div key={img.id} data-testid={`hero-image-${img.id}`} className="rounded-xl border border-brand-border overflow-hidden group">
                  <div className="aspect-video relative">
                    <img src={img.url} alt={img.title} className="w-full h-full object-cover" />
                    {assigned.length > 0 && (
                      <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                        {assigned.map(p => (
                          <span key={p} className="bg-brand-purple/90 text-white text-[10px] font-body px-2 py-0.5 rounded-full flex items-center gap-1"><CheckCircle size={10} />{p}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <Input value={img.title || ''} onChange={e => updateHeroTitle(img.id, e.target.value)} className="font-body text-xs mb-2 h-8" placeholder="Image title" />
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
                  {assignedHero ? <img src={assignedHero.url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon size={14} className="text-brand-text-muted/40" /></div>}
                </div>
                <div className="w-24 shrink-0">
                  <span className="font-body text-sm font-medium text-brand-text">{page.label}</span>
                  {page.required && <span className="font-body text-xs text-red-500 ml-1">*</span>}
                </div>
                <div className="flex-1">
                  <Select value={pageHeroes[page.key] || 'none'} onValueChange={val => assignHeroToPage(page.key, val)}>
                    <SelectTrigger className="font-body text-sm h-9"><SelectValue placeholder="No hero image" /></SelectTrigger>
                    <SelectContent>
                      {!page.required && <SelectItem value="none" className="font-body text-sm">None</SelectItem>}
                      {heroImages.map(img => <SelectItem key={img.id} value={img.id} className="font-body text-sm">{img.title || 'Untitled'}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PageContentTab({ label, field, settings, updateField }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">{label}</label>
        <RichTextEditor value={settings[field] || ''} onChange={val => updateField(field, val)} />
      </div>
    </div>
  );
}

export function ContactTab({ settings, updateField, onOpenContactPhotoPicker }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] space-y-4">
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-2 block">Contact Page Photo</label>
        <div className="flex gap-3 items-start">
          {settings.contact_image_url && (
            <img src={settings.contact_image_url} alt="Contact preview" className="w-32 h-24 object-cover rounded-xl border border-brand-border" />
          )}
          <div className="flex-1 space-y-2">
            <Input data-testid="contact-image-input" value={settings.contact_image_url || ''} onChange={e => updateField('contact_image_url', e.target.value)} placeholder="Paste image URL or choose from photos..." />
            <div className="flex gap-2">
              <Button variant="outline" onClick={onOpenContactPhotoPicker} className="font-body text-xs border-brand-purple/40 text-brand-purple hover:bg-brand-purple/5 rounded-full" data-testid="contact-choose-photo-btn">
                <FolderOpen size={14} className="mr-1" /> Choose from Photo Repository
              </Button>
              {settings.contact_image_url && (
                <Button variant="outline" onClick={() => updateField('contact_image_url', '')} className="font-body text-xs text-red-500 hover:text-red-600 rounded-full" data-testid="contact-remove-photo-btn">
                  <Trash2 size={14} className="mr-1" /> Remove
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">Phone Number</label>
        <Input value={settings.contact_phone || ''} onChange={e => updateField('contact_phone', e.target.value)} placeholder="(440) 555-0000" />
      </div>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">Contact Page Text</label>
        <RichTextEditor value={settings.contact_text || ''} onChange={val => updateField('contact_text', val)} />
      </div>
    </div>
  );
}
