import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ExternalLink } from 'lucide-react';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';
import { sanitizeHtml } from '../utils/sanitize';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ResourcesPage() {
  const [settings, setSettings] = useState(null);
  const [resources, setResources] = useState([]);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
    axios.get(`${API}/resources`).then(r => setResources(r.data.resources || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const heroUrl = getPageHeroUrl(settings, 'resources');

  return (
    <div data-testid="resources-page">
      {heroUrl && <HeroSection imageUrl={heroUrl} title="Resources" subtitle="Useful links for Geneva residents" />}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-12 md:py-20">
        {!heroUrl && <h1 data-testid="resources-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight mb-4">Resources</h1>}
        {settings?.resources_intro && (
          <div className="font-body text-base md:text-lg text-brand-text-muted mb-10 max-w-2xl blog-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(settings.resources_intro) }} />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resources.map((resource, i) => {
            const isPurple = i % 2 === 1;
            return (
            <a
              key={resource.id}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={`resource-item-${i}`}
              className={`rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 p-8 group block ${isPurple ? 'bg-brand-purple' : 'bg-white'}`}
            >
              {resource.thumbnail_photo_id && (
                <div className="aspect-video rounded-xl overflow-hidden mb-4">
                  <img src={`${API}/photos/${resource.thumbnail_photo_id}/file`} alt={resource.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className={`font-heading text-lg font-semibold mb-2 transition-colors ${isPurple ? 'text-white group-hover:text-white/80' : 'text-brand-text group-hover:text-brand-purple'}`}>{resource.title}</h3>
                  <p className={`font-body text-base leading-relaxed ${isPurple ? 'text-white/80' : 'text-brand-text-muted'}`}>{resource.description}</p>
                </div>
                <ExternalLink size={18} className={`flex-shrink-0 mt-1 transition-colors ${isPurple ? 'text-white/60 group-hover:text-white' : 'text-brand-text-muted group-hover:text-brand-purple'}`} />
              </div>
            </a>
            );
          })}
          {resources.length === 0 && (
            <p className="col-span-full text-center font-body text-brand-text-muted py-12">No resources available yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
