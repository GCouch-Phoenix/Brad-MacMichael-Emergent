import React, { useState, useEffect } from 'react';
import axios from 'axios';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';
import { sanitizeHtml } from '../utils/sanitize';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AboutPage() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const heroUrl = getPageHeroUrl(settings, 'about');

  return (
    <div data-testid="about-page">
      {heroUrl && (
        <HeroSection
          imageUrl={heroUrl}
          title="About Brad"
          subtitle="Dedicated to serving Geneva, Ohio with integrity and passion"
        />
      )}
      {!heroUrl && (
        <div className="bg-[#D1D1D6]/30 px-8 md:px-16 lg:px-24 py-12 md:py-16">
          <div className="max-w-7xl mx-auto">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight">About Brad</h1>
          </div>
        </div>
      )}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          <div className="lg:col-span-3">
            {settings?.about_content ? (
              <div className="blog-content font-body text-base text-brand-text leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(settings.about_content) }} />
            ) : (
              <div className="space-y-4">
                <div className="h-4 bg-brand-gray/40 rounded w-full animate-pulse" />
                <div className="h-4 bg-brand-gray/40 rounded w-5/6 animate-pulse" />
                <div className="h-4 bg-brand-gray/40 rounded w-4/5 animate-pulse" />
              </div>
            )}
          </div>
          <div className="lg:col-span-2">
            {settings?.about_image_url && (
              <img
                src={settings.about_image_url}
                alt="About Brad MacMichael"
                className="w-full rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] object-cover"
                loading="lazy"
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
