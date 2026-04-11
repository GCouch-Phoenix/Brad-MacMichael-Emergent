import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Tag, ArrowRight, Calendar } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { format } from 'date-fns';
import HeroSection from '../components/HeroSection';
import { getPageHeroUrl } from '../utils/heroUtils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function BlogPage() {
  const [blogs, setBlogs] = useState([]);
  const [tags, setTags] = useState([]);
  const [activeTag, setActiveTag] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [total, setTotal] = useState(0);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    axios.get(`${API}/tags`).then(r => setTags(r.data.tags || [])).catch(() => {});
    axios.get(`${API}/settings`).then(r => setSettings(r.data)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTag) params.set('tag', activeTag);
    if (!showAll) params.set('limit', '5');
    axios.get(`${API}/blogs?${params.toString()}`).then(r => {
      setBlogs(r.data.blogs || []);
      setTotal(r.data.total || 0);
    }).catch(() => {});
  }, [activeTag, showAll]);

  return (
    <div data-testid="blog-page">
      {(() => { const heroUrl = getPageHeroUrl(settings, 'blog'); return heroUrl ? <HeroSection imageUrl={heroUrl} title="Blog" subtitle="Thoughts, updates, and news from Councilman MacMichael" /> : null; })()}
      <section className="max-w-7xl mx-auto px-8 md:px-16 lg:px-24 py-12 md:py-20">
        {!getPageHeroUrl(settings, 'blog') && <h1 data-testid="blog-heading" className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light text-brand-text tracking-tight mb-4">Blog</h1>}
        {!getPageHeroUrl(settings, 'blog') && <p className="font-body text-base md:text-lg text-brand-text-muted mb-10">Thoughts, updates, and news from Councilman MacMichael</p>}

        {/* Tag Filter */}
        <div data-testid="tag-filter" className="flex flex-wrap gap-2 mb-10">
          <button
            onClick={() => setActiveTag(null)}
            className={`font-body text-sm px-4 py-2 rounded-full transition-all ${!activeTag ? 'bg-brand-purple text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`}
          >
            All
          </button>
          {tags.map(tag => (
            <button
              key={tag}
              data-testid={`tag-${tag.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => setActiveTag(tag)}
              className={`font-body text-sm px-4 py-2 rounded-full transition-all ${activeTag === tag ? 'bg-brand-purple text-white' : 'bg-white text-brand-text-muted hover:bg-brand-gray/50 border border-brand-border'}`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Blog List */}
        <div className="space-y-6">
          {blogs.map((blog, i) => (
            <Link
              key={blog.id}
              to={`/blog/${blog.id}`}
              data-testid={`blog-item-${i}`}
              className="block bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 p-8 group"
            >
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <div className="flex items-center gap-2 text-brand-text-muted">
                  <Calendar size={14} />
                  <span className="font-body text-xs">{blog.created_at ? format(new Date(blog.created_at), 'MMMM d, yyyy') : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {blog.tags?.map(tag => (
                    <Badge key={tag} variant="secondary" className="font-body text-xs bg-[#996699]/10 text-brand-purple border-0">
                      <Tag size={10} className="mr-1" />{tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <h2 className="font-heading text-xl md:text-2xl font-semibold text-brand-text mb-2 group-hover:text-brand-purple transition-colors">{blog.title}</h2>
              <p className="font-body text-sm text-brand-text-muted leading-relaxed line-clamp-2">{blog.excerpt}</p>
              <div className="mt-4 flex items-center gap-2 font-body text-sm text-brand-purple">
                Read More <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
          {blogs.length === 0 && (
            <p className="text-center font-body text-brand-text-muted py-12">No blog posts yet.</p>
          )}
        </div>

        {/* View More */}
        {!showAll && total > 5 && (
          <div className="text-center mt-10">
            <button
              data-testid="view-more-blogs"
              onClick={() => setShowAll(true)}
              className="font-body text-sm px-8 py-3 rounded-full bg-brand-purple text-white hover:bg-brand-purple-dark transition-all"
            >
              View All Posts ({total})
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
