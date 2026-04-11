import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Phone } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { Toaster } from '../components/ui/sonner';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';
import { sanitizeHtml } from '../utils/sanitize';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ContactPage() {
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      toast.error('Please fill in your name and message.');
      return;
    }
    setSending(true);
    try {
      await axios.post(`${API}/contacts`, form);
      toast.success('Message sent! Brad will get back to you soon.');
      setForm({ name: '', phone: '', message: '' });
    } catch {
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const heroUrl = getPageHeroUrl(settings, 'contact');

  return (
    <div data-testid="contact-page">
      <Toaster position="top-right" />
      {heroUrl && <HeroSection imageUrl={heroUrl} title="Contact Brad" subtitle="Your voice matters in shaping the future of Geneva" />}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-12 md:py-20">
        {!heroUrl && <h1 data-testid="contact-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight mb-4">Contact Brad</h1>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 mt-10">
          {/* Left: Info */}
          <div>
            {settings?.contact_image_url && (
              <img
                src={settings.contact_image_url}
                alt="Contact Brad MacMichael"
                className="w-full rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] mb-8 object-cover max-h-80"
                loading="lazy"
              />
            )}
            {settings?.contact_text && (
              <div className="blog-content font-body text-base text-brand-text leading-relaxed mb-6" dangerouslySetInnerHTML={{ __html: sanitizeHtml(settings.contact_text) }} />
            )}
            {settings?.contact_phone && (
              <div className="flex items-center gap-3 bg-white rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="w-12 h-12 rounded-full bg-brand-purple/10 flex items-center justify-center">
                  <Phone size={20} className="text-brand-purple" />
                </div>
                <div>
                  <p className="font-body text-xs text-brand-text-muted">Phone</p>
                  <p className="font-body text-lg font-medium text-brand-text">{settings.contact_phone}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Form */}
          <div>
            <form data-testid="contact-form" onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 space-y-6">
              <h3 className="font-heading text-xl font-semibold text-brand-text mb-2">Send a Message</h3>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Name *</label>
                <Input
                  data-testid="contact-name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  className="font-body"
                  required
                />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Phone</label>
                <Input
                  data-testid="contact-phone"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="(440) 555-0000"
                  className="font-body"
                />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Message *</label>
                <Textarea
                  data-testid="contact-message"
                  value={form.message}
                  onChange={e => setForm({ ...form, message: e.target.value })}
                  placeholder="What would you like to share with Councilman MacMichael?"
                  className="font-body min-h-[150px]"
                  required
                />
              </div>
              <Button
                data-testid="contact-submit"
                type="submit"
                disabled={sending}
                className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full py-3 font-body"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
