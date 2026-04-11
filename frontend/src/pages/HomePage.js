import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Calendar, MapPin, Clock, ArrowRight, Tag } from 'lucide-react';
import HeroSection from '../components/HeroSection';
import { Badge } from '../components/ui/badge';
import { format } from 'date-fns';
import { getPageHeroUrl } from '../utils/heroUtils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function HomePage() {
  const [settings, setSettings] = useState(null);
  const [events, setEvents] = useState([]);
  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
    axios.get(`${API}/events?limit=3`).then(r => setEvents(r.data.events?.slice(0, 3) || [])).catch(() => {});
    axios.get(`${API}/blogs?limit=2`).then(r => setBlogs(r.data.blogs?.slice(0, 2) || [])).catch(() => {});
  }, []);

  const heroUrl = getPageHeroUrl(settings, 'home');

  return (
    <div data-testid="home-page">
      <HeroSection
        imageUrl={heroUrl}
        title="Serving Geneva, Ohio"
        subtitle="Building a stronger community through transparency, dedication, and civic engagement."
      />

      {/* Events Section */}
      <section className="px-8 md:px-16 lg:px-24 py-16 md:py-24 max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 data-testid="upcoming-events-heading" className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-brand-text tracking-tight">
              Upcoming Events
            </h2>
            <p className="font-body text-sm text-brand-text-muted mt-2">Stay informed about what's happening in Geneva</p>
          </div>
          <Link to="/events" data-testid="view-all-events-link" className="hidden md:flex items-center gap-2 font-body text-sm text-brand-purple hover:text-brand-purple-dark transition-colors group">
            View All <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {events.map((event, i) => (
            <div
              key={event.id}
              data-testid={`event-card-${i}`}
              className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 overflow-hidden group"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              {event.image_url && (
                <div className="aspect-video overflow-hidden">
                  <img src={event.image_url} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                </div>
              )}
              <div className="p-8">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar size={14} className="text-brand-purple" />
                  <span className="font-body text-xs text-brand-text-muted">
                    {event.date ? format(new Date(event.date + 'T12:00:00'), 'MMMM d, yyyy') : ''}
                  </span>
                </div>
                <h3 className="font-heading text-xl font-semibold text-brand-text mb-2 group-hover:text-brand-purple transition-colors">{event.title}</h3>
                {event.location && (
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin size={14} className="text-brand-text-muted" />
                    <span className="font-body text-sm text-brand-text-muted">{event.location}</span>
                  </div>
                )}
                {event.time && (
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-brand-text-muted" />
                    <span className="font-body text-sm text-brand-text-muted">{event.time}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <Link to="/events" data-testid="view-all-events-mobile" className="md:hidden flex items-center justify-center gap-2 mt-8 font-body text-sm text-brand-purple">
          View All Events <ArrowRight size={16} />
        </Link>
      </section>

      {/* Blog Section */}
      <section className="bg-[#D1D1D6]/30 px-8 md:px-16 lg:px-24 py-16 md:py-24">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 data-testid="latest-posts-heading" className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-brand-text tracking-tight">
                Latest Posts
              </h2>
              <p className="font-body text-sm text-brand-text-muted mt-2">Thoughts and updates from Councilman MacMichael</p>
            </div>
            <Link to="/blog" data-testid="view-all-posts-link" className="hidden md:flex items-center gap-2 font-body text-sm text-brand-purple hover:text-brand-purple-dark transition-colors group">
              View All <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {blogs.map((blog, i) => (
              <Link
                key={blog.id}
                to={`/blog/${blog.id}`}
                data-testid={`blog-card-${i}`}
                className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 overflow-hidden group p-8"
              >
                <div className="flex flex-wrap gap-2 mb-4">
                  {blog.tags?.map(tag => (
                    <Badge key={tag} variant="secondary" className="font-body text-xs bg-[#996699]/10 text-brand-purple border-0">
                      <Tag size={10} className="mr-1" />{tag}
                    </Badge>
                  ))}
                </div>
                <h3 className="font-heading text-xl md:text-2xl font-semibold text-brand-text mb-3 group-hover:text-brand-purple transition-colors">{blog.title}</h3>
                <p className="font-body text-sm text-brand-text-muted leading-relaxed line-clamp-3">{blog.excerpt}</p>
                <div className="mt-4 flex items-center gap-2 font-body text-sm text-brand-purple">
                  Read More <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
          <Link to="/blog" data-testid="view-all-posts-mobile" className="md:hidden flex items-center justify-center gap-2 mt-8 font-body text-sm text-brand-purple">
            View All Posts <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
