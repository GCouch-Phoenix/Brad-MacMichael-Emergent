import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, ArrowRight, Tag } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { format } from 'date-fns';

export function EventCard({ event, index }) {
  return (
    <div
      data-testid={`event-card-${index}`}
      className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(153,102,153,0.12)] transition-all duration-300 overflow-hidden group"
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
  );
}

export function BlogCard({ blog, index }) {
  return (
    <Link
      to={`/blog/${blog.id}`}
      data-testid={`blog-card-${index}`}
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
  );
}

export function SectionHeader({ title, subtitle, linkTo, linkText, testId }) {
  return (
    <div className="flex items-end justify-between mb-10">
      <div>
        <h2 data-testid={testId} className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-brand-text tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="font-body text-sm text-brand-text-muted mt-2">{subtitle}</p>}
      </div>
      {linkTo && (
        <Link to={linkTo} className="hidden md:flex items-center gap-2 font-body text-sm text-brand-purple hover:text-brand-purple-dark transition-colors group">
          {linkText} <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
    </div>
  );
}
