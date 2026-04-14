import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Calendar, ArrowLeft, Tag } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { format } from 'date-fns';
import { sanitizeHtml } from '../utils/sanitize';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function BlogPostPage() {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [gallery, setGallery] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  useEffect(() => {
    axios.get(`${API}/blogs/${id}`).then(r => {
      setBlog(r.data);
      if (r.data.gallery_id) {
        axios.get(`${API}/galleries/${r.data.gallery_id}`).then(g => setGallery(g.data)).catch(() => {});
      }
    }).catch(() => {});
  }, [id]);

  if (!blog) {
    return (
      <div className="max-w-3xl mx-auto px-8 md:px-16 py-20">
        <div className="space-y-4 animate-pulse">
          <div className="h-8 bg-brand-gray/40 rounded w-3/4" />
          <div className="h-4 bg-brand-gray/40 rounded w-full" />
          <div className="h-4 bg-brand-gray/40 rounded w-5/6" />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="blog-post-page">
      <article className="max-w-3xl mx-auto px-8 md:px-16 py-12 md:py-20">
        <Link to="/blog" data-testid="back-to-blog" className="inline-flex items-center gap-2 font-body text-sm text-brand-text-muted hover:text-brand-purple transition-colors mb-8">
          <ArrowLeft size={16} /> Back to Blog
        </Link>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="flex items-center gap-2 text-brand-text-muted">
            <Calendar size={14} />
            <span className="font-body text-sm">{blog.created_at ? format(new Date(blog.created_at), 'MMMM d, yyyy') : ''}</span>
          </div>
        </div>

        <h1 data-testid="blog-post-title" className="font-heading text-3xl sm:text-4xl lg:text-5xl font-light text-brand-text tracking-tight mb-6">{blog.title}</h1>

        <div className="flex flex-wrap gap-2 mb-8">
          {blog.tags?.map(tag => (
            <Badge key={tag} variant="secondary" className="font-body text-xs bg-[#996699]/10 text-brand-purple border-0">
              <Tag size={10} className="mr-1" />{tag}
            </Badge>
          ))}
        </div>

        {blog.featured_image && (
          <img src={`${API}/photos/${blog.featured_image}/file`} alt={blog.title} className="w-full rounded-2xl mb-8 shadow-[0_8px_30px_rgb(0,0,0,0.08)]" loading="lazy" />
        )}

        <div data-testid="blog-post-content" className="blog-content font-body text-base text-brand-text leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(blog.content) }} />

        {/* Attached Gallery */}
        {gallery && gallery.photos && gallery.photos.length > 0 && (
          <div className="mt-12 pt-8 border-t border-brand-border">
            <h3 className="font-heading text-2xl font-normal text-brand-text mb-2">{gallery.title}</h3>
            {gallery.description && <p className="font-body text-sm text-brand-text-muted mb-6">{gallery.description}</p>}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {gallery.photos.map(photo => (
                <button
                  key={photo.id}
                  onClick={() => setLightboxPhoto(photo)}
                  className="rounded-xl overflow-hidden shadow-[0_4px_15px_rgb(0,0,0,0.06)] hover:shadow-[0_10px_30px_rgb(153,102,153,0.15)] transition-all group"
                >
                  <img src={`${API}/photos/${photo.id}/file`} alt={photo.alt_text || photo.title} className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Gallery Lightbox */}
        <Dialog open={!!lightboxPhoto} onOpenChange={() => setLightboxPhoto(null)}>
          <DialogContent className="max-w-4xl p-0 bg-black/95 border-0">
            {lightboxPhoto && (
              <div className="relative">
                <img src={`${API}/photos/${lightboxPhoto.id}/file`} alt={lightboxPhoto.alt_text || lightboxPhoto.title} className="w-full max-h-[85vh] object-contain" />
                {(lightboxPhoto.title || lightboxPhoto.cutline) && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
                    {lightboxPhoto.title && <p className="font-heading text-lg text-white">{lightboxPhoto.title}</p>}
                    {lightboxPhoto.cutline && <p className="font-body text-sm text-gray-300 mt-1">{lightboxPhoto.cutline}</p>}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </article>
    </div>
  );
}
